-- New questions. Run once in Supabase: project "daive", SQL Editor.
-- Only adds columns and relaxes old ones, so nothing already saved is lost.
alter table public.applications
  add column if not exists first_name text check (char_length(first_name) between 1 and 60),
  add column if not exists last_name  text check (char_length(last_name) between 1 and 60),
  add column if not exists handles    text check (char_length(handles) between 2 and 500),
  add column if not exists income     text check (income in ('0','under-1k','1k-5k','5k-20k','20k-plus')),
  add column if not exists goal       text check (goal in ('under-5k','5k-10k','10k-50k','50k-plus')),
  add column if not exists why        text check (char_length(why) between 10 and 2000),
  add column if not exists outcome    text check (char_length(outcome) between 10 and 2000);

-- the first version's questions are no longer asked
alter table public.applications
  alter column name drop not null, alter column kind drop not null, alter column link drop not null,
  alter column audience drop not null, alter column selling drop not null, alter column message drop not null;

-- visitors may fill in the new columns, and still can't read anything
grant insert (first_name, last_name, handles, income, goal, why, outcome) on public.applications to anon;
