\set ON_ERROR_STOP 0
\echo '--- T1 teams seeded (expect 8)'
select count(*) as teams from teams;
\echo '--- T2 settings row (expect purse 500, squad 8, base 10)'
select purse, squad_size, base_price, round from settings;
\echo '--- T3 realtime tables (expect 5)'
select count(*) from pg_publication_tables where pubname='supabase_realtime';
set role anon;
\echo '--- T4 public can read teams (expect 8)'
select count(*) from teams;
\echo '--- T5 public cannot add a player (expect 0 rows after)'
insert into players (name) values ('Hacker');
\echo '--- T6 public cannot change settings (expect UPDATE 0)'
update settings set purse = 9999;
\echo '--- T7 public cannot read contacts or backups (expect 0, 0)'
select count(*) from player_contacts; select count(*) from backups;
reset role;
set role authenticated;
\echo '--- T8 admin can add player + contact + bid'
insert into players (name, gender) values ('Test Player','Male');
insert into player_contacts (player_id, phone) select id, '9999999999' from players where name='Test Player';
insert into bids (player_id, team_id, amount) select p.id, t.id, 10 from players p, teams t where p.name='Test Player' and t.sort=1;
select count(*) as players, (select count(*) from player_contacts) as contacts, (select count(*) from bids) as bids from players;
\echo '--- T9 admin can update settings'
update settings set purse = 500 where id = 1;
reset role;
set role anon;
\echo '--- T10 public still cannot see the phone number (expect 0)'
select count(*) from player_contacts;
reset role;
\echo '--- T11 settings is single-row (expect error)'
insert into settings (id) values (2);
