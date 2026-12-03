create table if not exists public.products (
  id text primary key,
  name text,
  category text not null,
  price numeric(12, 2) check (price is null or price > 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  currency text not null default 'NGN' check (currency = 'NGN'),
  amount numeric(12, 2) not null check (amount > 0),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  flutterwave_transaction_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.orders enable row level security;

revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;
revoke all on public.orders from anon, authenticated;

drop policy if exists "Anyone can view active products" on public.products;
create policy "Anyone can view active products"
  on public.products for select
  to anon, authenticated
  using (active = true);

insert into public.products (id, name, category) values
  ('phone-01', 'iPhone 14 Pro / Pro Max camera lens protector', 'Accessories'),
  ('phone-02', 'Samsung Galaxy smartphones', 'Smartphones'),
  ('phone-03', null, 'Smartphones'),
  ('phone-04', null, 'Smartphones'),
  ('phone-05', null, 'Smartphones'),
  ('phone-06', null, 'Smartphones'),
  ('phone-07', null, 'Smartphones'),
  ('phone-08', null, 'Smartphones'),
  ('phone-09', null, 'Smartphones'),
  ('phone-10', null, 'Smartphones'),
  ('phone-11', null, 'Smartphones'),
  ('phone-12', null, 'Smartphones'),
  ('phone-13', 'iPhone 11', 'Smartphones'),
  ('phone-14', null, 'Smartphones'),
  ('smartwatch-01', 'GAGA SW10 smartwatch', 'Smartwatches'),
  ('smartwatch-02', 'Infinix XWATCH 3', 'Smartwatches'),
  ('smartwatch-03', 'Infinix XWATCH H5 Pro', 'Smartwatches'),
  ('smartwatch-04', 'itel Smart Watch Fit O20', 'Smartwatches'),
  ('smartwatch-05', 'Infinix XWATCH N5 Pro', 'Smartwatches'),
  ('smartwatch-06', 'itel Smart Watch Storm Ultra', 'Smartwatches'),
  ('smartwatch-07', 'Infinix XWATCH N4', 'Smartwatches'),
  ('smartwatch-08', 'oraimo Watch 2R', 'Smartwatches'),
  ('smartwatch-09', 'oraimo Watch 2R', 'Smartwatches'),
  ('audio-01', 'GAGA Rock & Roll wired earphones', 'Audio'),
  ('audio-02', 'GAGA Bluetooth earphones', 'Audio'),
  ('audio-03', 'itel BudsFit 5', 'Audio'),
  ('audio-04', 'itel BudsNeo 3', 'Audio'),
  ('audio-05', 'oraimo Strong Bass earphones', 'Audio'),
  ('audio-06', 'JBL Vibe Beam', 'Audio'),
  ('audio-07', 'oraimo OpenSnap', 'Audio'),
  ('audio-08', 'oraimo FreePods Lite', 'Audio'),
  ('audio-09', 'JBL Tune 770NC', 'Audio'),
  ('power-bank-01', 'GAGA PBA10 power bank', 'Power banks'),
  ('power-bank-02', 'GAGA PBA30 power bank', 'Power banks'),
  ('power-bank-03', 'GAGA PBB30-QL power bank', 'Power banks'),
  ('power-bank-04', 'GAGA PBA20 power bank', 'Power banks'),
  ('power-bank-05', 'Infinix GT POWER power bank', 'Power banks'),
  ('power-bank-06', 'oraimo Cannon 3 mini charger', 'Charging'),
  ('charging-01', 'itel BL-5C battery', 'Accessories'),
  ('charging-02', 'Samsung 45 W PD power adapter', 'Charging'),
  ('charging-03', 'Samsung 45 W PD power adapter', 'Charging'),
  ('charging-04', 'oraimo charging cables', 'Charging'),
  ('accessory-01', null, 'Audio'),
  ('accessory-02', null, 'Accessories'),
  ('accessory-03', null, 'Audio')
on conflict (id) do nothing;
