-- 0001_initial.sql
-- DR. MEOWW Mobile (Tahap 3) - Initial Supabase schema, RPC, RLS, and Storage policies.
--
-- Notes:
-- - DB uses snake_case; API/services map to camelCase DTOs in src/types/dto.ts.
-- - Run this in Supabase SQL Editor or via Supabase CLI migration flow.
-- - Review bucket creation section: storage.buckets insert may require SQL Editor with
--   sufficient privileges in Supabase dashboard.

begin;

-- Extensions ----------------------------------------------------------------
create extension if not exists pgcrypto;

-- Enums ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'internal_role') then
    create type public.internal_role as enum ('driver', 'staff');
  end if;

  if not exists (select 1 from pg_type where typname = 'branch_id') then
    create type public.branch_id as enum ('sukun', 'pakis');
  end if;

  if not exists (select 1 from pg_type where typname = 'service_method') then
    create type public.service_method as enum ('drop_off', 'on_site', 'pick_up_delivery', 'house_call');
  end if;

  if not exists (select 1 from pg_type where typname = 'weight_category') then
    create type public.weight_category as enum ('XS', 'S', 'M_L', 'XL');
  end if;

  if not exists (select 1 from pg_type where typname = 'cat_temperament') then
    create type public.cat_temperament as enum ('normal', 'anxious', 'aggressive');
  end if;

  if not exists (select 1 from pg_type where typname = 'grooming_package_id') then
    create type public.grooming_package_id as enum ('komplit', 'hair_skin', 'sensitive_skin');
  end if;

  if not exists (select 1 from pg_type where typname = 'booking_status') then
    create type public.booking_status as enum ('waiting', 'bathing', 'drying_finishing', 'ready');
  end if;

  if not exists (select 1 from pg_type where typname = 'dispatch_status') then
    create type public.dispatch_status as enum ('assigned', 'heading_to_location', 'picked_up', 'delivering_home', 'completed');
  end if;
end $$;

-- Tables --------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  role public.internal_role not null,
  branch_id public.branch_id not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  branch_id public.branch_id not null,
  service_method public.service_method not null,
  package_id public.grooming_package_id not null,
  cat_name text not null check (char_length(trim(cat_name)) > 0),
  weight_category public.weight_category not null,
  temperament public.cat_temperament not null default 'normal',
  customer_name text not null check (char_length(trim(customer_name)) > 0),
  customer_phone text not null check (char_length(regexp_replace(customer_phone, '\D', '', 'g')) >= 10),
  pickup_lat double precision,
  pickup_lng double precision,
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  total_price integer not null check (total_price >= 0),
  booking_date date not null,
  time_slot text not null check (char_length(trim(time_slot)) > 0),
  grooming_status public.booking_status not null default 'waiting',
  dispatch_status public.dispatch_status,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_pickup_coords_pair check (
    (pickup_lat is null and pickup_lng is null) or
    (pickup_lat is not null and pickup_lng is not null)
  )
);

create table if not exists public.task_updates (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  updated_by uuid not null references public.profiles(id) on delete restrict,
  actor_role public.internal_role not null,
  temperature_c numeric(4,1),
  is_temp_normal boolean,
  photo_path text,
  photo_signed_url text,
  notes text,
  created_at timestamptz not null default now(),
  constraint task_updates_temp_range check (
    temperature_c is null or (temperature_c >= 30.0 and temperature_c <= 45.0)
  )
);

alter table public.task_updates
  add column if not exists photo_signed_url text;

-- Helper functions ----------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.current_profile()
returns public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select p.*
  from public.profiles p
  where p.id = auth.uid()
  limit 1;
$$;

create or replace function public.is_active_internal()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
      and p.role in ('driver', 'staff')
  );
$$;

create or replace function public.current_branch_id()
returns public.branch_id
language sql
stable
security definer
set search_path = public
as $$
  select p.branch_id
  from public.profiles p
  where p.id = auth.uid()
    and p.is_active = true
  limit 1;
$$;

-- Indexes -------------------------------------------------------------------
create index if not exists idx_profiles_branch_role on public.profiles(branch_id, role, is_active);
create index if not exists idx_bookings_branch_date on public.bookings(branch_id, booking_date, created_at desc);
create index if not exists idx_bookings_booking_code on public.bookings(booking_code);
create index if not exists idx_task_updates_booking_created on public.task_updates(booking_id, created_at desc);

-- Triggers ------------------------------------------------------------------
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

-- RPC -----------------------------------------------------------------------
-- Generate a short human-friendly booking code with collision retry.
create or replace function public.generate_booking_code()
returns text
language plpgsql
volatile
as $$
declare
  candidate text;
  exists_code boolean;
begin
  loop
    candidate := 'DMW-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    select exists(select 1 from public.bookings b where b.booking_code = candidate) into exists_code;
    exit when not exists_code;
  end loop;
  return candidate;
end;
$$;

-- Guest booking creation (anon/authenticated callable via RPC only).
create or replace function public.create_guest_booking(
  p_branch_id public.branch_id,
  p_service_method public.service_method,
  p_package_id public.grooming_package_id,
  p_cat_name text,
  p_weight_category public.weight_category,
  p_temperament public.cat_temperament,
  p_booking_date date,
  p_time_slot text,
  p_customer_name text,
  p_customer_phone text,
  p_pickup_lat double precision default null,
  p_pickup_lng double precision default null,
  p_delivery_fee integer default 0,
  p_total_price integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings;
  v_code text;
  v_phone text;
begin
  if p_booking_date is null then
    raise exception 'booking_date wajib diisi';
  end if;

  -- Grooming/courier are closed on Friday (day-of-week 5 in PostgreSQL; Sunday=0).
  if extract(dow from p_booking_date)::int = 5 then
    raise exception 'Layanan grooming dan kurir libur hari Jumat';
  end if;

  if char_length(trim(coalesce(p_cat_name, ''))) = 0 then
    raise exception 'Nama kucing wajib diisi';
  end if;

  if char_length(trim(coalesce(p_customer_name, ''))) = 0 then
    raise exception 'Nama pemilik wajib diisi';
  end if;

  v_phone := regexp_replace(coalesce(p_customer_phone, ''), '\D', '', 'g');
  if char_length(v_phone) < 10 then
    raise exception 'Nomor WhatsApp tidak valid';
  end if;

  if (p_pickup_lat is null) <> (p_pickup_lng is null) then
    raise exception 'Koordinat pickup tidak lengkap';
  end if;

  if p_delivery_fee < 0 or p_total_price < 0 then
    raise exception 'Nominal biaya tidak valid';
  end if;

  v_code := public.generate_booking_code();

  insert into public.bookings (
    booking_code, branch_id, service_method, package_id, cat_name, weight_category,
    temperament, customer_name, customer_phone, pickup_lat, pickup_lng,
    delivery_fee, total_price, booking_date, time_slot, grooming_status
  ) values (
    v_code, p_branch_id, p_service_method, p_package_id, trim(p_cat_name), p_weight_category,
    p_temperament, trim(p_customer_name), v_phone, p_pickup_lat, p_pickup_lng,
    p_delivery_fee, p_total_price, p_booking_date, trim(p_time_slot), 'waiting'
  )
  returning * into v_booking;

  return jsonb_build_object(
    'id', v_booking.id,
    'bookingCode', v_booking.booking_code,
    'branchId', v_booking.branch_id,
    'catName', v_booking.cat_name,
    'serviceMethod', v_booking.service_method,
    'groomingStatus', v_booking.grooming_status,
    'dispatchStatus', v_booking.dispatch_status,
    'bookingDate', v_booking.booking_date,
    'timeSlot', v_booking.time_slot
  );
end;
$$;

-- Guest tracking lookup by booking code. Returns only safe/public fields.
create or replace function public.get_booking_by_code(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_booking public.bookings;
  v_last_update public.task_updates;
  v_photo_signed_url text;
begin
  if char_length(trim(coalesce(p_code, ''))) = 0 then
    return null;
  end if;

  select b.*
  into v_booking
  from public.bookings b
  where upper(b.booking_code) = upper(trim(p_code))
  limit 1;

  if not found then
    return null;
  end if;

  select tu.*
  into v_last_update
  from public.task_updates tu
  where tu.booking_id = v_booking.id
  order by tu.created_at desc
  limit 1;

  -- Return the latest time-limited signed URL generated when staff/driver uploaded evidence.
  v_photo_signed_url := v_last_update.photo_signed_url;

  return jsonb_build_object(
    'id', v_booking.id,
    'bookingCode', v_booking.booking_code,
    'branchId', v_booking.branch_id,
    'catName', v_booking.cat_name,
    'serviceMethod', v_booking.service_method,
    'groomingStatus', v_booking.grooming_status,
    'dispatchStatus', v_booking.dispatch_status,
    'temperatureC', v_last_update.temperature_c,
    'isTempNormal', v_last_update.is_temp_normal,
    'photoSignedUrl', v_photo_signed_url,
    'bookingDate', v_booking.booking_date,
    'timeSlot', v_booking.time_slot
  );
end;
$$;

grant execute on function public.create_guest_booking(
  public.branch_id, public.service_method, public.grooming_package_id, text,
  public.weight_category, public.cat_temperament, date, text, text, text,
  double precision, double precision, integer, integer
) to anon, authenticated;

grant execute on function public.get_booking_by_code(text) to anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select, update on table public.profiles to authenticated;
grant select, insert, update on table public.bookings to authenticated;
grant select, insert on table public.task_updates to authenticated;

-- RLS -----------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.task_updates enable row level security;

-- Profiles: user can read own profile; active internal can read profiles in same branch
-- only if needed later (kept narrow now: own profile only).
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
on public.profiles
for select
to authenticated
using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

-- Bookings: no direct anon select/insert; guest uses RPC. Internal reads/writes only
-- for their active branch.
drop policy if exists bookings_select_internal_branch on public.bookings;
create policy bookings_select_internal_branch
on public.bookings
for select
to authenticated
using (
  public.is_active_internal()
  and branch_id = public.current_branch_id()
);

drop policy if exists bookings_insert_internal_branch on public.bookings;
create policy bookings_insert_internal_branch
on public.bookings
for insert
to authenticated
with check (
  public.is_active_internal()
  and branch_id = public.current_branch_id()
);

drop policy if exists bookings_update_internal_branch on public.bookings;
create policy bookings_update_internal_branch
on public.bookings
for update
to authenticated
using (
  public.is_active_internal()
  and branch_id = public.current_branch_id()
)
with check (
  public.is_active_internal()
  and branch_id = public.current_branch_id()
);

-- Task updates: internal only, branch must match booking branch, updated_by = self.
drop policy if exists task_updates_select_internal_branch on public.task_updates;
create policy task_updates_select_internal_branch
on public.task_updates
for select
to authenticated
using (
  public.is_active_internal()
  and exists (
    select 1
    from public.bookings b
    where b.id = task_updates.booking_id
      and b.branch_id = public.current_branch_id()
  )
);

drop policy if exists task_updates_insert_internal_branch on public.task_updates;
create policy task_updates_insert_internal_branch
on public.task_updates
for insert
to authenticated
with check (
  public.is_active_internal()
  and updated_by = auth.uid()
  and exists (
    select 1
    from public.bookings b
    where b.id = task_updates.booking_id
      and b.branch_id = public.current_branch_id()
  )
);

-- Storage buckets -----------------------------------------------------------
-- Private buckets for clinical/handover evidence. If this insert fails in CLI migration
-- context, create buckets manually in Supabase Dashboard with public=false.
insert into storage.buckets (id, name, public)
values
  ('handover-photos', 'handover-photos', false),
  ('intake-photos', 'intake-photos', false)
on conflict (id) do nothing;

-- Storage RLS policies: active internal users can manage files in these private buckets.
-- Access is narrowed to authenticated active internal users; branch-level path convention
-- should be enforced by service layer (e.g., {branchId}/{bookingId}/...).
drop policy if exists storage_internal_read_handover on storage.objects;
create policy storage_internal_read_handover
on storage.objects
for select
to authenticated
using (
  bucket_id = 'handover-photos'
  and public.is_active_internal()
);

drop policy if exists storage_internal_insert_handover on storage.objects;
create policy storage_internal_insert_handover
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'handover-photos'
  and public.is_active_internal()
);

drop policy if exists storage_internal_update_handover on storage.objects;
create policy storage_internal_update_handover
on storage.objects
for update
to authenticated
using (
  bucket_id = 'handover-photos'
  and public.is_active_internal()
)
with check (
  bucket_id = 'handover-photos'
  and public.is_active_internal()
);

drop policy if exists storage_internal_read_intake on storage.objects;
create policy storage_internal_read_intake
on storage.objects
for select
to authenticated
using (
  bucket_id = 'intake-photos'
  and public.is_active_internal()
);

drop policy if exists storage_internal_insert_intake on storage.objects;
create policy storage_internal_insert_intake
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'intake-photos'
  and public.is_active_internal()
);

drop policy if exists storage_internal_update_intake on storage.objects;
create policy storage_internal_update_intake
on storage.objects
for update
to authenticated
using (
  bucket_id = 'intake-photos'
  and public.is_active_internal()
)
with check (
  bucket_id = 'intake-photos'
  and public.is_active_internal()
);

commit;
