-- Indus Premier League auction: run this once in Supabase → SQL Editor → New query → Run.
-- Safe to re-run: it only creates what is missing.

create extension if not exists pgcrypto;

-- ---------- Tables ----------
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  purse int not null default 500,
  squad_size int not null default 8,
  base_price int not null default 10,
  round text not null default 'women',          -- women | main | second
  current_player_id uuid,
  current_bid int,
  leading_team_id uuid,
  updated_at timestamptz not null default now()
);
insert into settings (id) values (1) on conflict (id) do nothing;

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  color text not null,
  tone text not null default 'w',                -- w = white text on the colour, d = dark text
  captain_id uuid,
  sort int not null default 0
);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  lot int,
  name text not null,
  gender text,                                   -- Male | Female
  level text,                                    -- Beginner | Occasional | Regular | Advanced
  role text,
  style text,
  last_team text,
  jersey text,
  photo_url text,
  cricheroes_url text,
  stats jsonb not null default '{}'::jsonb,      -- matches, runs, sr, wickets, economy, best
  status text not null default 'pool',           -- pool | live | sold | unsold | captain
  team_id uuid references teams(id) on delete set null,
  price int,
  sold_round text,
  sold_at timestamptz,
  created_at timestamptz not null default now()
);

-- Contact details are kept apart so the public can never read them.
create table if not exists player_contacts (
  player_id uuid primary key references players(id) on delete cascade,
  email text,
  phone text
);

create table if not exists bids (
  id bigint generated always as identity primary key,
  player_id uuid references players(id) on delete cascade,
  team_id uuid references teams(id) on delete cascade,
  amount int not null,
  created_at timestamptz not null default now()
);

-- Append-only activity log; "before" holds what to restore on Undo.
create table if not exists events (
  id bigint generated always as identity primary key,
  type text not null,
  summary text not null,
  before jsonb,
  created_at timestamptz not null default now()
);

create table if not exists backups (
  id bigint generated always as identity primary key,
  reason text,
  data jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------- Security: everyone can read, only the signed-in admin can change ----------
alter table settings enable row level security;
alter table teams enable row level security;
alter table players enable row level security;
alter table player_contacts enable row level security;
alter table bids enable row level security;
alter table events enable row level security;
alter table backups enable row level security;

do $$
declare t text;
begin
  foreach t in array array['settings','teams','players','bids','events'] loop
    execute format('drop policy if exists "public read" on %I', t);
    execute format('create policy "public read" on %I for select using (true)', t);
  end loop;
  foreach t in array array['settings','teams','players','player_contacts','bids','events','backups'] loop
    execute format('drop policy if exists "admin write" on %I', t);
    execute format('create policy "admin write" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ---------- Live updates ----------
do $$
declare t text;
begin
  foreach t in array array['settings','teams','players','bids','events'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = t) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;

-- ---------- Player photos ----------
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
on conflict (id) do nothing;
drop policy if exists "photos public read" on storage.objects;
create policy "photos public read" on storage.objects for select using (bucket_id = 'photos');
drop policy if exists "photos admin write" on storage.objects;
create policy "photos admin write" on storage.objects for all to authenticated
  using (bucket_id = 'photos') with check (bucket_id = 'photos');

-- ---------- The 8 teams ----------
insert into teams (name, color, tone, sort)
select * from (values
  ('Magenta Marvels', '#C2185B', 'w', 1),
  ('White Warriors', '#F7F7F5', 'd', 2),
  ('Golden Reincarnations', '#E0B23A', 'd', 3),
  ('Bleed Blue', '#2457D6', 'w', 4),
  ('Orange Titans', '#FF6B00', 'd', 5),
  ('Black Caps', '#0A0A0A', 'w', 6),
  ('Purple Rockstars', '#7442E0', 'w', 7),
  ('Red Devils', '#D32F2F', 'w', 8)
) as v(name, color, tone, sort)
where not exists (select 1 from teams);

-- Table access for the website's API roles (row-level security above still decides who may write).
grant usage on schema public to anon, authenticated;
grant select on settings, teams, players, bids, events to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
