-- ============================================================================
-- ORION Migration 005: Complaint Notifications (Trigger, Strict RLS, Realtime)
-- ============================================================================
-- Behavior:
--   - When a resident complaint is inserted into public.service_requests,
--     creates one minimal notification per deduplicated Manager and Security
--     user assigned to that same tower (NOT Admins, NOT other towers).
--   - Users can only SELECT their own notifications and UPDATE only is_read.
--   - Anon has zero access.
-- ============================================================================

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references public.profiles(id) on delete cascade,
  tower_id uuid not null references public.towers(id) on delete cascade,
  service_request_id uuid not null references public.service_requests(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient_unread
  on public.notifications (recipient_user_id, is_read, created_at desc);

-- Trigger function: notify only Manager & Security users assigned to NEW.tower_id
create or replace function public.notify_tower_staff_on_service_request()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_tower_code text;
begin
  select t.code
  into v_tower_code
  from public.towers t
  where t.id = new.tower_id;

  insert into public.notifications (
    recipient_user_id,
    tower_id,
    service_request_id,
    title,
    message
  )
  select distinct
    ua.user_id,
    new.tower_id,
    new.id,
    'New Tower Complaint',
    'A new complaint was submitted in Tower ' || coalesce(v_tower_code, 'Assigned') || '. Open Complaints to review.'
  from public.user_assignments ua
  join public.profiles p on p.id = ua.user_id
  where ua.tower_id = new.tower_id
    and p.role in ('manager', 'security');

  return new;
end;
$$;

drop trigger if exists trg_notify_tower_staff_on_service_request on public.service_requests;
create trigger trg_notify_tower_staff_on_service_request
  after insert on public.service_requests
  for each row
  execute function public.notify_tower_staff_on_service_request();

-- Enable RLS and restrict privileges strictly
alter table public.notifications enable row level security;

revoke all on table public.notifications from anon;
revoke all on table public.notifications from authenticated;
grant select, update (is_read) on table public.notifications to authenticated;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (recipient_user_id = auth.uid());

drop policy if exists "notifications_update_own_read" on public.notifications;
create policy "notifications_update_own_read"
  on public.notifications for update
  to authenticated
  using (recipient_user_id = auth.uid())
  with check (recipient_user_id = auth.uid());

-- Safely add public.notifications to supabase_realtime publication
do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end $$;
