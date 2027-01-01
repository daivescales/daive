-- DAIVE DEVELOPMENT: everything the database needs, in one go.
-- Supabase > project "daive" > SQL Editor > New query > paste all of this > Run.
-- Safe to run again. It adds what is missing and never removes an application.
-- When it finishes it shows a secret. Copy it: the Google Sheet script asks for it.

-- 1. The applications table -------------------------------------------------------------
create table if not exists public.applications (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email      text not null check (char_length(email) between 5 and 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status     text not null default 'new' check (status in ('new','contacted','booked','client','passed'))
);
alter table public.applications
  add column if not exists first_name text check (char_length(first_name) between 1 and 60),
  add column if not exists last_name  text check (char_length(last_name) between 1 and 60),
  add column if not exists handles    text check (char_length(handles) between 2 and 500),
  add column if not exists income     text check (income in ('0','under-1k','1k-5k','5k-20k','20k-plus')),
  add column if not exists goal       text check (goal in ('under-5k','5k-10k','10k-50k','50k-plus')),
  add column if not exists why        text check (char_length(why) between 10 and 2000),
  add column if not exists outcome    text check (char_length(outcome) between 10 and 2000);
create index if not exists applications_created_at_idx on public.applications (created_at desc);

-- 2. Visitors can send an application and do nothing else ---------------------------------
alter table public.applications enable row level security;
revoke all on public.applications from anon, authenticated;
grant insert (first_name, last_name, email, handles, income, goal, why, outcome) on public.applications to anon;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'applications' and policyname = 'Visitors can apply') then
    create policy "Visitors can apply" on public.applications for insert to anon with check (status = 'new');
  end if;
end $$;

-- 3. Where the Google Sheet connection is kept. Not reachable from the website. -----------
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.sheet (
  only_one boolean primary key default true check (only_one),
  url      text,
  secret   text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
alter table private.sheet enable row level security;
revoke all on private.sheet from public, anon, authenticated;
insert into private.sheet default values on conflict do nothing;

-- 4. Sending to the sheet -----------------------------------------------------------------
create or replace function private.send_to_sheet(rows jsonb, removed jsonb default '[]') returns void
language plpgsql security definer set search_path = '' as $$
declare s private.sheet;
begin
  select * into s from private.sheet;
  if s.url is null then return; end if; -- not connected yet
  perform net.http_post(
    url := s.url,
    body := jsonb_build_object('secret', s.secret, 'rows', rows, 'removed', removed),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 30000);
end $$;

-- every new, changed or deleted application goes straight to the sheet
create or replace function private.application_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then perform private.send_to_sheet('[]', jsonb_build_array(old.id));
  else perform private.send_to_sheet(jsonb_build_array(to_jsonb(new))); end if;
  return null;
exception when others then
  raise warning 'application saved, but not sent to the sheet: %', sqlerrm; -- never lose an application over the sheet
  return null;
end $$;
create or replace trigger application_to_sheet after insert or update or delete on public.applications
  for each row execute function private.application_changed();

-- sends many at once, 100 to a message. The sheet updates what it has and adds what it hasn't, so nothing doubles up.
create or replace function private.resend_to_sheet(since timestamptz default '-infinity') returns integer
language plpgsql security definer set search_path = '' as $$
declare batch jsonb; total integer := 0;
begin
  for batch in
    select jsonb_agg(to_jsonb(a) - 'n' order by a.created_at)
    from (select *, row_number() over (order by created_at) n from public.applications where created_at >= since) a
    group by (a.n - 1) / 100 order by (a.n - 1) / 100
  loop
    perform private.send_to_sheet(batch); total := total + jsonb_array_length(batch);
  end loop;
  return total;
end $$;

-- run once, with the address Google gives you
create or replace function private.connect_sheet(address text) returns text
language plpgsql security definer set search_path = '' as $$
declare total integer;
begin
  if address is null or trim(address) !~ '^https://script\.google\.com/.+/exec$' then
    raise exception 'That is not the Web app address. It starts with https://script.google.com/ and ends with /exec';
  end if;
  update private.sheet set url = trim(address) where only_one;
  perform private.send_to_sheet('[]'); -- sets up the headings even when there is nothing to send
  total := private.resend_to_sheet();
  return 'Connected. Sent ' || total || ' application(s) to the sheet.';
end $$;

-- each night, send the last week again in case Google was down when one came in
select cron.schedule('applications-to-sheet', '15 8 * * *', $$select private.resend_to_sheet(now() - interval '7 days')$$);

-- Postgres lets everyone run new functions unless told otherwise
revoke all on all functions in schema private from public, anon, authenticated;

-- 5. Copy this for the Google Sheet script ------------------------------------------------
select secret as "Copy this secret" from private.sheet;
