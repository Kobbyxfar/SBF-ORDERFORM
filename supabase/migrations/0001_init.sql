-- StyleByFef Operations ERP — initial schema
-- Run this once in the Supabase SQL Editor (Project → SQL Editor → New query → paste → Run).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- PROFILES — one row per rep, linked 1:1 to auth.users. Role lives here, not
-- in the client, so it can be enforced server-side.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text not null,
  role text not null default 'Sales Rep' check (role in ('Sales Rep', 'UK Team', 'Manager', 'Admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are viewable by any signed-in rep"
  on public.profiles for select
  using (auth.role() = 'authenticated');

create policy "a rep can update their own display name"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Prevent a rep from granting themselves a higher role through the app —
-- role changes must go through the Supabase dashboard's Table Editor, which
-- connects as postgres and bypasses RLS entirely, or a service-role script.
create or replace function public.lock_profile_role()
returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and auth.role() <> 'service_role' then
    new.role := old.role;
  end if;
  return new;
end;
$$;

create trigger trg_lock_profile_role
  before update on public.profiles
  for each row execute function public.lock_profile_role();

-- Auto-create a profile row the moment a rep is invited/created in Supabase
-- Auth. Name comes from invite metadata if you set it, else the email prefix.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'role', 'Sales Rep')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.current_role_name()
returns text language sql stable as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- CUSTOMERS — read-only reference/search list (seed via CSV import in the
-- Supabase Table Editor, or a one-off script from customers.json).
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  ucin text unique,
  customer_name text not null,
  phone text,
  location text,
  email text
);

alter table public.customers enable row level security;

create policy "customers are viewable by any signed-in rep"
  on public.customers for select
  using (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------------
-- ORDERS + ORDER_ITEMS
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id text primary key,
  stage text not null default 'Awaiting UK',
  platform text not null default 'WhatsApp',
  payment_status text not null default 'Pending',
  created_date date not null default current_date,
  prepared_by text,
  customer_name text not null,
  customer_ucin text,
  customer_location text,
  customer_phone text,
  amount_paid_gbp numeric not null default 0,
  amount_paid_usd numeric not null default 0,
  amount_paid_ghs numeric not null default 0,
  order_notes text,
  uk_notes text,
  sorting_notes text,
  consignment text,
  sorted_by text,
  verified_by text,
  packaged_by text,
  split_note text,
  split_from text,
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_stage on public.orders (stage);
create index if not exists idx_orders_consignment on public.orders (consignment);

create table if not exists public.order_items (
  id text primary key,
  order_id text not null references public.orders (id) on delete cascade,
  position integer not null default 0,
  category text,
  description text not null,
  size text,
  qty integer not null default 1,
  currency text not null default 'GBP',
  unit_price numeric not null default 0,
  weight_kg numeric not null default 0,
  service_charge_percent numeric not null default 0,
  ready boolean not null default true,
  image text,
  boxes integer[] not null default '{}'
);

create index if not exists idx_order_items_order_id on public.order_items (order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "authenticated reps can view all orders"
  on public.orders for select using (auth.role() = 'authenticated');
create policy "authenticated reps can create orders"
  on public.orders for insert with check (auth.role() = 'authenticated');
create policy "authenticated reps can update orders"
  on public.orders for update using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admins can delete orders"
  on public.orders for delete using (public.current_role_name() = 'Admin');

create policy "authenticated reps can view all order items"
  on public.order_items for select using (auth.role() = 'authenticated');
create policy "authenticated reps can create order items"
  on public.order_items for insert with check (auth.role() = 'authenticated');
create policy "authenticated reps can update order items"
  on public.order_items for update using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "authenticated reps can delete order items"
  on public.order_items for delete using (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------------
-- SERVER-SIDE WORKFLOW ENFORCEMENT
-- Mirrors the client-side gating (constants.js: canEditUKStages,
-- canAdvanceToVerified, canAdvanceToDelivery) so a direct API call can't
-- skip the rules the UI enforces. Keep both in sync if the workflow changes.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_order_workflow()
returns trigger language plpgsql as $$
declare
  actor_role text := public.current_role_name();
begin
  -- Only UK Team / Admin can move an order OUT of "Awaiting UK" or "In UK".
  if old.stage in ('Awaiting UK', 'In UK')
     and new.stage is distinct from old.stage
     and actor_role not in ('UK Team', 'Admin') then
    raise exception 'Only the UK team can move orders out of "%"', old.stage;
  end if;

  -- "Verified by" needs two different reps (sorted_by, verified_by).
  if new.stage = 'Verified by' and new.stage is distinct from old.stage then
    if new.sorted_by is null or new.verified_by is null
       or lower(trim(new.sorted_by)) = lower(trim(new.verified_by)) then
      raise exception 'Needs a second, different rep to tick verified before moving to "Verified by"';
    end if;
  end if;

  -- "Ready for Delivery" needs three different reps (sorted, verified, packaged).
  if new.stage = 'Ready for Delivery' and new.stage is distinct from old.stage then
    if new.sorted_by is null or new.verified_by is null or new.packaged_by is null
       or lower(trim(new.sorted_by)) = lower(trim(new.verified_by))
       or lower(trim(new.verified_by)) = lower(trim(new.packaged_by))
       or lower(trim(new.sorted_by)) = lower(trim(new.packaged_by)) then
      raise exception 'Needs three different reps (sorted, verified, packaged) before "Ready for Delivery"';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_enforce_order_workflow
  before update on public.orders
  for each row execute function public.enforce_order_workflow();

-- ---------------------------------------------------------------------------
-- REALTIME — so every rep's board updates live without a refresh.
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.order_items;
