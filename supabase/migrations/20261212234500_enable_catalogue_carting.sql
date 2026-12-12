alter table public.products
  alter column stock_quantity set default 999999;

update public.products
set stock_quantity = 999999,
    updated_at = now()
where stock_quantity is null;
