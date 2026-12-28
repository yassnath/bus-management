-- ============================================================================
-- SEJALUR BUS MANAGEMENT - SUPABASE DATABASE SCHEMA & RLS POLICIES
-- Jalankan query ini secara berurutan di Supabase SQL Editor.
-- ============================================================================

-- 1. EXTENSIONS
create extension if not exists "pgcrypto";

-- 2. ENUM TYPES
do $$ begin
  create type public.user_role as enum (
    'User',
    'Admin',
    'Driver',
    'Bendahara',
    'Koordinator'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_status as enum (
    'Menunggu',
    'Sudah Naik',
    'Turun',
    'Tidak Hadir'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.finance_type as enum ('Pemasukan', 'Pengeluaran');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.finance_status as enum ('Menunggu', 'Disetujui', 'Ditolak');
exception when duplicate_object then null; end $$;

-- 3. TABEL PROFILES (Terhubung ke auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role public.user_role not null default 'User',
  branch text not null default 'Malang',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Trigger otomatis membuat profil saat user dibuat di Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, role, branch)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'User'),
    coalesce(new.raw_user_meta_data->>'branch', 'Malang')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. TABEL TRIPS (Armada & Jadwal)
create table if not exists public.trips (
  id text primary key,
  time text not null,
  bus text not null,
  crew text not null,
  driver text not null,
  member text not null,
  branch text not null,
  layout smallint not null check (layout in (3, 4)),
  fare integer not null check (fare >= 0),
  reverse boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. TABEL TICKETS (Penjualan Tiket & Penumpang)
create table if not exists public.tickets (
  code text primary key,
  booking text not null,
  trip_id text not null references public.trips(id) on update cascade,
  travel_date date not null,
  seat text not null,
  from_stop smallint not null check (from_stop between 0 and 3),
  to_stop smallint not null check (to_stop between 0 and 3),
  passenger_name text not null,
  passenger_phone text not null,
  assistance text default '',
  amount integer not null check (amount >= 0),
  method text not null,
  agent_id uuid references public.profiles(id),
  agent_name text not null,
  shift_id text not null,
  status public.ticket_status not null default 'Menunggu',
  cancelled boolean not null default false,
  refund_requested boolean not null default false,
  refund_amount integer default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_tickets_trip_date on public.tickets (trip_id, travel_date);
create index if not exists idx_tickets_booking on public.tickets (booking);

-- 6. TABEL PAYMENT_DOCS (Upload Bukti Pembayaran User)
create table if not exists public.payment_docs (
  id text primary key,
  ticket_code text not null,
  booking text not null default '-',
  amount integer not null check (amount > 0),
  method text not null,
  note text default '',
  image_url text not null,
  file_name text not null,
  uploaded_by uuid references public.profiles(id),
  uploaded_by_name text not null,
  branch text not null default 'Malang',
  created_at timestamptz not null default now()
);

-- 7. TABEL FINANCE_TRANSACTIONS (Pemasukan & Pengeluaran)
create table if not exists public.finance_transactions (
  id text primary key,
  tx_date date not null default current_date,
  type public.finance_type not null,
  category text not null,
  description text not null,
  amount integer not null check (amount > 0),
  branch text not null default 'Malang',
  trip_id text references public.trips(id) on delete set null,
  receipt_url text,
  receipt_file_name text,
  submitted_by uuid references public.profiles(id),
  submitted_by_name text not null,
  status public.finance_status not null default 'Menunggu',
  verified_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_finance_date_type on public.finance_transactions (tx_date desc, type);

-- 8. TABEL SHIFTS & AUDIT_LOGS
create table if not exists public.shifts (
  id text primary key,
  shift_date date not null,
  agent_name text not null,
  amount integer not null default 0,
  closed_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  who text not null,
  reason text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS) - SISTEM INTERNAL (TIDAK ADA AKSES TAMU/ANON)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.tickets enable row level security;
alter table public.payment_docs enable row level security;
alter table public.finance_transactions enable row level security;
alter table public.shifts enable row level security;
alter table public.audit_logs enable row level security;

-- Helper function cek role user yang sedang login
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Profiles: semua user login bisa lihat daftar akun; hanya Admin bisa ubah role
create policy "Authenticated users can view profiles"
  on public.profiles for select to authenticated using (true);

create policy "Admin can update profiles"
  on public.profiles for update to authenticated
  using (public.current_user_role() = 'Admin');

-- Trips: semua user login bisa lihat; Admin/Koordinator bisa kelola
create policy "Authenticated users can view trips"
  on public.trips for select to authenticated using (true);

create policy "Admin or Koordinator can manage trips"
  on public.trips for all to authenticated
  using (public.current_user_role() in ('Admin', 'Koordinator'))
  with check (public.current_user_role() in ('Admin', 'Koordinator'));

-- Tickets / Penumpang: semua user login bisa baca; Admin/Koordinator/Driver bisa kelola
create policy "Authenticated users can view tickets"
  on public.tickets for select to authenticated using (true);

create policy "Staff can insert and update tickets"
  on public.tickets for all to authenticated
  using (public.current_user_role() in ('Admin', 'Koordinator', 'Driver'))
  with check (public.current_user_role() in ('Admin', 'Koordinator', 'Driver'));

-- Payment Docs: semua staf login bisa lihat & upload
create policy "Authenticated users can view payment_docs"
  on public.payment_docs for select to authenticated using (true);

create policy "Authenticated users can insert payment_docs"
  on public.payment_docs for insert to authenticated
  with check (auth.uid() is not null);

-- Finance Transactions:
-- Semua staf login bisa lihat & upload Pengeluaran (status Menunggu)
-- Admin, Bendahara, Koordinator bisa insert Pemasukan & update/delete status (Setujui/Tolak)
create policy "Authenticated users can view finance"
  on public.finance_transactions for select to authenticated using (true);

create policy "Authenticated users can submit expense"
  on public.finance_transactions for insert to authenticated
  with check (
    auth.uid() is not null
    and (
      type = 'Pengeluaran'
      or public.current_user_role() in ('Admin', 'Bendahara')
    )
  );

create policy "Finance admins can update or delete finance"
  on public.finance_transactions for update to authenticated
  using (public.current_user_role() in ('Admin', 'Bendahara'));

create policy "Finance admins can delete finance"
  on public.finance_transactions for delete to authenticated
  using (public.current_user_role() in ('Admin', 'Bendahara'));

-- Shifts & Audit Logs
create policy "Authenticated users can view shifts"
  on public.shifts for select to authenticated using (true);

create policy "Staff can insert shifts"
  on public.shifts for insert to authenticated with check (auth.uid() is not null);

create policy "Authenticated users can view and insert audit_logs"
  on public.audit_logs for select to authenticated using (true);

create policy "Authenticated users can insert audit_logs"
  on public.audit_logs for insert to authenticated with check (auth.uid() is not null);

-- ============================================================================
-- 10. STORAGE BUCKETS UNTUK BUKTI BAYAR & NOTA PENGELUARAN
-- ============================================================================
insert into storage.buckets (id, name, public)
values
  ('payment-proofs', 'payment-proofs', false),
  ('expense-receipts', 'expense-receipts', false)
on conflict (id) do nothing;

create policy "Authenticated users can upload proofs and receipts"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('payment-proofs', 'expense-receipts'));

create policy "Authenticated users can view proofs and receipts"
  on storage.objects for select to authenticated
  using (bucket_id in ('payment-proofs', 'expense-receipts'));

-- ============================================================================
-- 11. SEED DATA AWAL ARMADA (TRIPS)
-- ============================================================================
insert into public.trips (id, time, bus, crew, driver, member, branch, layout, fare, reverse)
values
  ('SL-071', '07.30', 'SL–071', 'Dimas', 'Wahyu', 'Sari Transport', 'Malang', 4, 65000, false),
  ('SL-092', '09.15', 'SL–092', 'Hana', 'Bagus', 'Sari Transport', 'Malang', 4, 65000, false),
  ('SL-114', '11.45', 'SL–114', 'Yoga', 'Arif', 'Mitra Jaya', 'Malang', 3, 70000, false),
  ('SL-143', '14.00', 'SL–143', 'Rina', 'Eko', 'Mitra Jaya', 'Surabaya', 4, 65000, true)
on conflict (id) do nothing;
