-- ============================================================================
-- ORION Migration 007: CCTV Storage Signed URL & Path Normalization Fix
-- ============================================================================
-- Fixes "Object not found" when generating signed URLs from the browser:
--   1. Trims accidental whitespace / carriage returns (\r) or leading slashes
--      from public.cctv_recordings.storage_path (common after CSV imports).
--   2. Ensures storage.objects SELECT policy on 'cctv-recordings' permits
--      authenticated Admin/Manager/Security users for their assigned towers
--      via either the folder prefix (<TOWER_CODE>/...) OR a matching row in
--      public.cctv_recordings.
-- ============================================================================

-- 1. Clean up any leading slashes, bucket prefixes, or trailing whitespace/CR in metadata
update public.cctv_recordings
set storage_path = regexp_replace(
  regexp_replace(trim(both E' \t\r\n' from storage_path), '^/+', ''),
  '^cctv-recordings/',
  ''
)
where storage_path ~ '^\s|^/|^cctv-recordings/|[\r\n\s]$';

-- 2. Re-apply tower-scoped Storage SELECT policy on storage.objects
drop policy if exists "cctv_storage_select_by_tower" on storage.objects;
create policy "cctv_storage_select_by_tower"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'cctv-recordings'
    and public.current_user_role() in ('admin', 'manager', 'security')
    and (
      exists (
        select 1
        from public.towers t
        where upper(t.code) = upper((storage.foldername(name))[1])
          and public.has_tower_access(t.id)
      )
      or exists (
        select 1
        from public.cctv_recordings cr
        where cr.storage_path = name
          and public.has_tower_access(cr.tower_id)
      )
    )
  );
