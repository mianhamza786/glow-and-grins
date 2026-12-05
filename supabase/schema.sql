-- Glow & Grins Clinic Management Schema
-- Run this in the Supabase SQL editor, then run supabase/seed.sql (or use the app seed script).

create extension if not exists "pgcrypto";

do $$ begin
  create type user_role as enum ('admin', 'reception', 'doctor');
exception when duplicate_object then null;
end $$;

create table if not exists doctors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  specialty text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- password_hash must NEVER be selected via anon/authenticated client policies
create table if not exists app_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  role user_role not null,
  doctor_id uuid references doctors(id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  constraint doctor_role_requires_doctor
    check (
      (role = 'doctor' and doctor_id is not null)
      or (role <> 'doctor' and doctor_id is null)
    )
);

create index if not exists app_users_role_idx on app_users(role);
create index if not exists app_users_doctor_id_idx on app_users(doctor_id);

create table if not exists procedures (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'General',
  price numeric(12, 2) not null check (price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists procedures_category_name_lower_idx
  on procedures (lower(category), lower(name));

-- If upgrading an existing DB, run:
-- alter table procedures add column if not exists category text not null default 'General';
-- drop index if exists procedures_name_lower_idx;

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  quantity integer not null default 0 check (quantity >= 0),
  buy_price numeric(12, 2) not null default 0 check (buy_price >= 0),
  sell_price numeric(12, 2) not null default 0 check (sell_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists products_name_lower_idx on products (lower(name));

create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  cnic text not null default '',
  address text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists patients_phone_idx on patients(phone);
create index if not exists patients_name_idx on patients(name);

create table if not exists visits (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique,
  patient_id uuid not null references patients(id) on delete restrict,
  doctor_id uuid not null references doctors(id) on delete restrict,
  procedure_id uuid not null references procedures(id) on delete restrict,
  procedure_name text not null,
  procedure_price numeric(12, 2) not null,
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  products_total numeric(12, 2) not null default 0,
  original_amount numeric(12, 2) not null,
  total_paid numeric(12, 2) not null,
  visit_date timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists visits_visit_date_idx on visits(visit_date);
create index if not exists visits_doctor_id_idx on visits(doctor_id);
create index if not exists visits_patient_id_idx on visits(patient_id);

create table if not exists visit_products (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  unit_price numeric(12, 2) not null,
  quantity integer not null check (quantity > 0),
  line_total numeric(12, 2) not null
);

create index if not exists visit_products_visit_id_idx on visit_products(visit_id);

create table if not exists rate_lists (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  uploaded_at timestamptz not null default now(),
  procedures_added integer not null default 0
);

-- RLS on: app uses service role on the Next.js server only.
-- No anon policies = browser clients cannot read password hashes or mutate data.
alter table doctors enable row level security;
alter table app_users enable row level security;
alter table procedures enable row level security;
alter table products enable row level security;
alter table patients enable row level security;
alter table visits enable row level security;
alter table visit_products enable row level security;
alter table rate_lists enable row level security;
