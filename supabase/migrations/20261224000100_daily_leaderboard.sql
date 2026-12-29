create table public.gomi_daily_scores (
  challenge_date date not null,
  player_id uuid not null,
  display_name text not null check (char_length(display_name) between 1 and 24),
  score integer not null check (score >= 0),
  sorted integer not null check (sorted between 0 and 18),
  submitted_at timestamptz not null default now(),
  primary key (challenge_date, player_id)
);

create index gomi_daily_scores_rank on public.gomi_daily_scores
  (challenge_date, score desc, sorted desc, submitted_at, player_id);

alter table public.gomi_daily_scores enable row level security;
revoke all on public.gomi_daily_scores from public, anon, authenticated, service_role;
grant select, insert on public.gomi_daily_scores to service_role;
