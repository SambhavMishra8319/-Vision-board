-- Triggers and functions. All use an empty search_path and qualified names.

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','vision_boards','board_assets','goals','milestones',
    'habits','habit_logs','tasks','journal_entries','subscriptions']
  loop
    execute format('create trigger set_updated_at before update on public.%I
      for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Profile and free subscription for every new account.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(
    new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80))
  on conflict (id) do nothing;
  insert into public.subscriptions (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- version changes only with canvas, and clients cannot set it themselves.
create function public.bump_board_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.version := case when new.canvas is distinct from old.canvas
    then old.version + 1 else old.version end;
  return new;
end $$;

create trigger bump_board_version before update on public.vision_boards
  for each row execute function public.bump_board_version();

-- Returns null when the goal has no milestones.
create function public.milestone_progress(p_goal_id uuid) returns smallint
language sql stable set search_path = '' as $$
  select case when count(*) = 0 then null
    else round(100.0 * count(*) filter (where is_completed) / count(*))::smallint end
  from public.milestones where goal_id = p_goal_id
$$;

-- Keeps status, progress and completed_at consistent. An explicit status change
-- wins over a progress change made in the same statement.
create function public.sync_goal_state() returns trigger
language plpgsql set search_path = '' as $$
declare
  derived smallint;
  status_changed boolean := tg_op = 'INSERT' or new.status is distinct from old.status;
begin
  if tg_op = 'UPDATE' and new.auto_progress and new.status <> 'completed' then
    derived := public.milestone_progress(new.id);
    if derived is not null then new.progress := derived; end if;
  end if;

  if new.status = 'completed' and status_changed then
    new.progress := 100;
  elsif tg_op = 'INSERT' or (not status_changed and new.progress is distinct from old.progress) then
    if new.progress = 100 then
      new.status := 'completed';
    elsif new.status = 'completed' or (new.status = 'not_started' and new.progress > 0) then
      new.status := 'in_progress';
    end if;
  end if;

  if new.status = 'completed' then
    new.completed_at := case when tg_op = 'UPDATE' and old.status = 'completed'
      then old.completed_at else coalesce(new.completed_at, now()) end;
  else
    new.completed_at := null;
  end if;
  return new;
end $$;

create trigger sync_goal_state before insert or update on public.goals
  for each row execute function public.sync_goal_state();

create function public.sync_milestone_completion() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not new.is_completed then
    new.completed_at := null;
  elsif tg_op = 'INSERT' or not old.is_completed then
    new.completed_at := now();
  else
    new.completed_at := old.completed_at;
  end if;
  return new;
end $$;

create trigger sync_milestone_completion before insert or update on public.milestones
  for each row execute function public.sync_milestone_completion();

-- Pushes derived progress up to the goal after any milestone change.
create function public.refresh_goal_progress() returns trigger
language plpgsql set search_path = '' as $$
declare
  gid uuid := coalesce(new.goal_id, old.goal_id);
  derived smallint := public.milestone_progress(gid);
begin
  if derived is not null then
    update public.goals set progress = derived
    where id = gid and auto_progress and progress is distinct from derived;
  end if;
  return null;
end $$;

create trigger refresh_goal_progress
  after insert or delete or update of is_completed on public.milestones
  for each row execute function public.refresh_goal_progress();

-- Lets a signed-in user delete their own account without the app ever holding
-- a service role key. Rows cascade from auth.users; the app removes stored
-- files through the Storage API first.
create function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.delete_own_account() to authenticated;
grant execute on function public.milestone_progress(uuid) to authenticated;
