-- Run this ONCE in Supabase > SQL Editor (safe to run again).
-- Requires public.is_owner() from supabase.sql (already there). Does NOT touch your admin email.
-- Bucket "portfolio-assets": site/... = files from the assets/ folder, uploads/... = pictures you change in the admin.

insert into storage.buckets (id, name, public)
values ('portfolio-assets', 'portfolio-assets', true)
on conflict (id) do update set public = true;

drop policy if exists "portfolio-assets read" on storage.objects;
drop policy if exists "portfolio-assets insert" on storage.objects;
drop policy if exists "portfolio-assets update" on storage.objects;
drop policy if exists "portfolio-assets delete" on storage.objects;

create policy "portfolio-assets read" on storage.objects for select
  using (bucket_id = 'portfolio-assets');
create policy "portfolio-assets insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio-assets' and public.is_owner());
create policy "portfolio-assets update" on storage.objects for update to authenticated
  using (bucket_id = 'portfolio-assets' and public.is_owner())
  with check (bucket_id = 'portfolio-assets' and public.is_owner());
create policy "portfolio-assets delete" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio-assets' and public.is_owner());
