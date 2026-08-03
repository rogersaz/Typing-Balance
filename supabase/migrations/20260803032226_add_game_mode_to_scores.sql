alter table public.scores
  add column if not exists game_mode text not null default 'focus';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'scores_game_mode_check'
      and conrelid = 'public.scores'::regclass
  ) then
    alter table public.scores
      add constraint scores_game_mode_check
      check (game_mode in ('focus', 'falling'));
  end if;
end
$$;

grant select (game_mode) on table public.scores to anon, authenticated;

create index if not exists scores_game_mode_level_score_idx
  on public.scores (game_mode, level, score desc);
