create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  delivery_city text,
  delivery_address text,
  delivery_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "Customers can view own profile" on public.profiles;
create policy "Customers can view own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "Customers can create own profile" on public.profiles;
create policy "Customers can create own profile"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "Customers can update own profile" on public.profiles;
create policy "Customers can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

alter table public.orders
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists checkout_intent_id uuid;

create index if not exists orders_user_id_created_at_idx
  on public.orders (user_id, created_at desc);

grant select on public.orders to authenticated;
drop policy if exists "Customers can view own orders" on public.orders;
create policy "Customers can view own orders"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid());

create table if not exists public.checkout_intents (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'awaiting_store_notification'
    check (status in ('awaiting_store_notification', 'awaiting_store_confirmation', 'availability_confirmed', 'payment_started', 'paid', 'cancelled')),
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  delivery_city text not null,
  delivery_address text not null,
  delivery_note text,
  currency text not null default 'NGN' check (currency = 'NGN'),
  amount numeric(12, 2) not null check (amount > 0),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  customer_notified_at timestamptz,
  availability_confirmed_at timestamptz,
  order_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant all on public.profiles, public.checkout_intents to service_role;
alter table public.checkout_intents enable row level security;
revoke all on public.checkout_intents from anon;
grant select on public.checkout_intents to authenticated;

drop policy if exists "Customers can view own checkout attempts" on public.checkout_intents;
create policy "Customers can view own checkout attempts"
  on public.checkout_intents for select
  to authenticated
  using (user_id = auth.uid());

create index if not exists checkout_intents_user_id_created_at_idx
  on public.checkout_intents (user_id, created_at desc);

alter table public.orders
  add constraint orders_checkout_intent_id_fkey
  foreign key (checkout_intent_id) references public.checkout_intents(id) on delete set null;

create unique index if not exists orders_checkout_intent_id_key
  on public.orders (checkout_intent_id);
