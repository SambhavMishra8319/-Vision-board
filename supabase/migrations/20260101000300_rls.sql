-- Row Level Security: signed-in users reach only their own rows; anon reaches nothing.

do $$
declare t text;
begin
  foreach t in array array['vision_boards','board_assets','goals','milestones','habits',
    'habit_logs','tasks','journal_entries']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner select" on public.%I for select to authenticated
      using ((select auth.uid()) = user_id)', t);
    execute format('create policy "owner insert" on public.%I for insert to authenticated
      with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "owner update" on public.%I for update to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "owner delete" on public.%I for delete to authenticated
      using ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Profiles are created by the signup trigger and removed with the account.
alter table public.profiles enable row level security;
create policy "owner select" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "owner update" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke all on public.profiles from anon, authenticated;
grant select, update on public.profiles to authenticated;

-- Plans are read-only for users: nobody can upgrade themselves.
alter table public.subscriptions enable row level security;
create policy "owner select" on public.subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;

-- Server-side administration (tests, support tooling). Bypasses RLS by design.
grant all on all tables in schema public to service_role;
