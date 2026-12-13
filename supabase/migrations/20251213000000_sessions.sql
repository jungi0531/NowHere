-- 지금여기: 로그인한 사용자 본인의 명상 기록만 읽고 추가할 수 있습니다.
-- Supabase SQL Editor에 이 파일 전체를 붙여 넣고 실행하세요.

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  planned_seconds integer not null,
  actual_seconds integer not null,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  note text,
  created_at timestamptz not null default now(),
  constraint sessions_planned_range check (planned_seconds between 60 and 10800),
  constraint sessions_actual_range check (actual_seconds between 0 and planned_seconds),
  constraint sessions_time_order check (ended_at >= started_at),
  constraint sessions_note_length check (
    note is null or char_length(btrim(note)) between 1 and 80
  )
);

create index sessions_user_started_idx
  on public.sessions (user_id, started_at desc);

alter table public.sessions enable row level security;

create policy "sessions_select_own"
  on public.sessions
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "sessions_insert_own"
  on public.sessions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

revoke all on table public.sessions from anon, authenticated;
grant select, insert on table public.sessions to authenticated;
