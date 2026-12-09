-- ============================================================================
-- ORION Migration 006: CCTV Recordings Metadata & Private Storage Bucket RLS
-- ============================================================================
-- Creates:
--   1. Private Storage bucket: 'cctv-recordings'
--   2. Metadata table: public.cctv_recordings (tower-scoped)
--   3. Strict RLS on both public.cctv_recordings and storage.objects
--
-- Expected Storage Upload Folder Structure:
--   <TOWER_CODE>/<YYYY-MM-DD>/<filename>.mp4
--   Example: A1/2026-12-09/cam-01-lobby.mp4
-- ============================================================================

-- 1. Create private Storage bucket for CCTV recordings
insert into storage.buckets (id, name, public)
values ('cctv-recordings', 'cctv-recordings', false)
on conflict (id) do nothing;

-- 2. CCTV Recordings Metadata Table
create table if not exists public.cctv_recordings (
  id uuid primary key default gen_random_uuid(),
  tower_id uuid not null references public.towers(id) on delete cascade,
  camera_id text not null,
  camera_name text not null,
  location text not null,
  recording_date date not null,
  recorded_at timestamptz not null,
  duration_seconds integer,
  storage_path text not null unique,
  is_demo boolean not null default true,
  verification_status text not null default 'unverified' check (verification_status in ('unverified', 'verified')),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_cctv_recordings_tower_date
  on public.cctv_recordings (tower_id, recording_date desc, camera_id);

-- 3. RLS on public.cctv_recordings
alter table public.cctv_recordings enable row level security;

revoke all on table public.cctv_recordings from anon;
revoke all on table public.cctv_recordings from authenticated;
grant select on table public.cctv_recordings to authenticated;
grant insert, update, delete on table public.cctv_recordings to authenticated;

drop policy if exists "cctv_select_staff_by_tower" on public.cctv_recordings;
create policy "cctv_select_staff_by_tower"
  on public.cctv_recordings for select
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

drop policy if exists "cctv_admin_write" on public.cctv_recordings;
create policy "cctv_admin_write"
  on public.cctv_recordings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Storage RLS on storage.objects for bucket 'cctv-recordings'
-- Folder convention: <TOWER_CODE>/<YYYY-MM-DD>/<filename>.mp4
drop policy if exists "cctv_storage_select_by_tower" on storage.objects;
create policy "cctv_storage_select_by_tower"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'cctv-recordings'
    and public.current_user_role() in ('admin', 'manager', 'security')
    and exists (
      select 1
      from public.towers t
      where t.code = (storage.foldername(name))[1]
        and public.has_tower_access(t.id)
    )
  );

drop policy if exists "cctv_storage_admin_write" on storage.objects;
create policy "cctv_storage_admin_write"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'cctv-recordings'
    and public.is_admin()
  )
  with check (
    bucket_id = 'cctv-recordings'
    and public.is_admin()
  );
