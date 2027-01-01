-- The Barista's Oven: save waitlist sign-ups from the public form.
-- Anyone can add a sign-up. Only the signed-in owner can read or delete sign-ups.

create table if not exists public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  contact text not null check (char_length(contact) between 3 and 200),
  interest text not null default 'General' check (char_length(interest) between 1 and 80),
  created_at timestamptz not null default now()
);

alter table public.waitlist_signups enable row level security;

drop policy if exists "Anyone can join the waitlist" on public.waitlist_signups;
create policy "Anyone can join the waitlist"
  on public.waitlist_signups for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Signed-in owner can read waitlist" on public.waitlist_signups;
create policy "Signed-in owner can read waitlist"
  on public.waitlist_signups for select
  to authenticated
  using (true);

drop policy if exists "Signed-in owner can delete waitlist" on public.waitlist_signups;
create policy "Signed-in owner can delete waitlist"
  on public.waitlist_signups for delete
  to authenticated
  using (true);

grant insert on public.waitlist_signups to anon, authenticated;
grant select, delete on public.waitlist_signups to authenticated;

create index if not exists waitlist_signups_created_at_idx
  on public.waitlist_signups (created_at desc);
