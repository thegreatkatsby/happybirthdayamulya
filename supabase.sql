alter table public.submissions
  add column if not exists name text,
  add column if not exists relationship text,
  add column if not exists memory text,
  add column if not exists wish text,
  add column if not exists signature text,
  add column if not exists photos text[],
  add column if not exists consent boolean default false;

alter table public.submissions enable row level security;

drop policy if exists "Public can submit contributions" on public.submissions;
create policy "Public can submit contributions"
on public.submissions
for insert
to anon
with check (consent = true);

drop policy if exists "Authenticated organizers can read contributions" on public.submissions;
create policy "Authenticated organizers can read contributions"
on public.submissions
for select
to authenticated
using (true);

insert into storage.buckets (id, name, public)
values ('scrapbook', 'scrapbook', false)
on conflict (id) do update set public = false;

drop policy if exists "Public can upload scrapbook photos" on storage.objects;
create policy "Public can upload scrapbook photos"
on storage.objects
for insert
to anon
with check (bucket_id = 'scrapbook');

drop policy if exists "Authenticated organizers can read scrapbook photos" on storage.objects;
create policy "Authenticated organizers can read scrapbook photos"
on storage.objects
for select
to authenticated
using (bucket_id = 'scrapbook');
