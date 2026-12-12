alter table public.products
  add column if not exists stock_quantity integer default 999999;

update public.products
set stock_quantity = 999999
where stock_quantity is null;

alter table public.products
  drop constraint if exists products_stock_quantity_check,
  add constraint products_stock_quantity_check
    check (stock_quantity is null or stock_quantity >= 0);

create unique index if not exists orders_flutterwave_transaction_id_key
  on public.orders (flutterwave_transaction_id)
  where flutterwave_transaction_id is not null;
