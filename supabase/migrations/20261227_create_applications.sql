create table public.applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 5 and 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  kind text not null check (kind in ('creator','brand','both')),
  link text not null check (char_length(link) between 2 and 300),
  audience text not null check (audience in ('under-5k','5k-25k','25k-100k','100k-plus')),
  selling text not null check (selling in ('selling','not-converting','not-yet')),
  message text not null check (char_length(message) between 10 and 3000),
  status text not null default 'new' check (status in ('new','contacted','booked','client','passed'))
);
alter table public.applications enable row level security;
revoke all on public.applications from anon, authenticated;
grant insert (name, email, kind, link, audience, selling, message) on public.applications to anon;
create policy "Visitors can apply" on public.applications for insert to anon with check (status = 'new');
create index applications_created_at_idx on public.applications (created_at desc);
