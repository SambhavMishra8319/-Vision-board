-- Core schema. Every private table carries user_id, and child tables reference
-- their parent by (id, user_id) so a row can never point at another user's data,
-- even if RLS were misconfigured.

create type public.priority_level as enum ('low', 'medium', 'high');
create type public.goal_status as enum ('not_started', 'in_progress', 'completed', 'paused');
create type public.mood_kind as enum ('great', 'good', 'okay', 'low', 'rough');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  bio text not null default '' check (char_length(bio) <= 280),
  avatar_path text,
  timezone text not null default 'UTC' check (char_length(timezone) <= 64),
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  life_categories text[] not null default '{}' check (cardinality(life_categories) <= 12),
  aspirations text[] not null default '{}' check (cardinality(aspirations) <= 20),
  notification_prefs jsonb not null
    default '{"tasks": true, "habits": true, "goals": true}'::jsonb
    check (jsonb_typeof(notification_prefs) = 'object'),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vision_boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  category text not null default 'other' check (char_length(category) <= 40),
  -- Structured, editable canvas document. Never a flattened image.
  canvas jsonb not null
    check (jsonb_typeof(canvas) = 'object' and jsonb_typeof(canvas -> 'elements') = 'array'),
  -- Optimistic concurrency token: bumped by the trigger whenever canvas changes.
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index vision_boards_user_updated_idx on public.vision_boards (user_id, updated_at desc);

create table public.board_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  board_id uuid not null,
  storage_path text not null unique check (char_length(storage_path) <= 300),
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  width integer not null check (width between 1 and 20000),
  height integer not null check (height between 1 and 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (board_id, user_id) references public.vision_boards (id, user_id) on delete cascade,
  -- The object must live in the owner's folder for that board.
  check (storage_path like user_id::text || '/' || board_id::text || '/%')
);
create index board_assets_board_idx on public.board_assets (board_id, user_id);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  vision_board_id uuid,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '' check (char_length(description) <= 4000),
  category text not null default 'other' check (char_length(category) <= 40),
  start_date date,
  target_date date,
  priority public.priority_level not null default 'medium',
  status public.goal_status not null default 'not_started',
  progress smallint not null default 0 check (progress between 0 and 100),
  -- When true and the goal has milestones, progress is derived from them.
  auto_progress boolean not null default true,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (target_date is null or start_date is null or target_date >= start_date),
  check (status <> 'completed' or progress = 100),
  check ((status = 'completed') = (completed_at is not null)),
  foreign key (vision_board_id, user_id) references public.vision_boards (id, user_id)
    on delete set null (vision_board_id)
);
create index goals_user_status_idx on public.goals (user_id, status);
create index goals_user_target_idx on public.goals (user_id, target_date);
create index goals_board_idx on public.goals (vision_board_id) where vision_board_id is not null;

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id uuid not null,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '' check (char_length(description) <= 1000),
  due_date date,
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (is_completed = (completed_at is not null)),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);
create index milestones_goal_idx on public.milestones (goal_id, user_id);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  color text not null default 'sand' check (char_length(color) <= 20),
  -- Weekdays the habit is due, 0 = Sunday ... 6 = Saturday.
  schedule smallint[] not null default '{0,1,2,3,4,5,6}'
    check (cardinality(schedule) between 1 and 7 and schedule <@ '{0,1,2,3,4,5,6}'::smallint[]),
  is_active boolean not null default true,
  start_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index habits_user_idx on public.habits (user_id, is_active);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null,
  -- Calendar date in the user's own timezone.
  log_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (habit_id, log_date),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index habit_logs_user_date_idx on public.habit_logs (user_id, log_date);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id uuid,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  due_date date,
  priority public.priority_level not null default 'medium',
  -- Null means open; there is no separate flag that could disagree.
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id)
    on delete set null (goal_id)
);
create index tasks_open_idx on public.tasks (user_id, due_date) where completed_at is null;
create index tasks_done_idx on public.tasks (user_id, completed_at) where completed_at is not null;
create index tasks_goal_idx on public.tasks (goal_id) where goal_id is not null;

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date date not null,
  title text not null default '' check (char_length(title) <= 160),
  content text not null check (char_length(content) between 1 and 20000),
  mood public.mood_kind,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_user_date_idx on public.journal_entries (user_id, entry_date desc, id desc);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  status text not null default 'active' check (status in ('active', 'past_due', 'canceled')),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
