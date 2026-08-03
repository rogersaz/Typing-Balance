-- The scoreboard is public to read, but all writes must pass through the
-- submit-score Edge Function, which uses the service role after validation.
alter table public.scores enable row level security;

drop policy if exists "Authenticated users can read scores" on public.scores;
drop policy if exists "Public can read scores" on public.scores;
create policy "Public can read scores"
on public.scores
for select
to anon, authenticated
using (true);

revoke all privileges on table public.scores from anon, authenticated;
grant select (name, level, score, created_at) on table public.scores to anon, authenticated;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'scores_name_length_check'
      and conrelid = 'public.scores'::regclass
  ) then
    alter table public.scores
      add constraint scores_name_length_check
      check (char_length(btrim(name)) between 1 and 12);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'scores_level_check'
      and conrelid = 'public.scores'::regclass
  ) then
    alter table public.scores
      add constraint scores_level_check
      check (level is null or level between 1 and 3);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'scores_value_check'
      and conrelid = 'public.scores'::regclass
  ) then
    alter table public.scores
      add constraint scores_value_check
      check (score between 0 and 1800);
  end if;
end
$$;

create table if not exists public.score_submission_limits (
  client_hash text primary key,
  window_started_at timestamptz not null default now(),
  attempt_count integer not null default 1 check (attempt_count > 0),
  updated_at timestamptz not null default now()
);

comment on table public.score_submission_limits is
  'Durable rate-limit state for the submit-score Edge Function. Contains only hashed client identifiers.';

alter table public.score_submission_limits enable row level security;
revoke all privileges on table public.score_submission_limits from anon, authenticated;
grant all privileges on table public.score_submission_limits to service_role;
