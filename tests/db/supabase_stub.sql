-- Minimal stand-ins for what a Supabase project already has, so schema.sql can be tested on plain Postgres.
create role anon nologin; create role authenticated nologin;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create publication supabase_realtime;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
grant usage on schema public, storage to anon, authenticated;
grant all on all tables in schema storage to anon, authenticated;
