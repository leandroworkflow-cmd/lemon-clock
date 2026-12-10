create table products (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  model text not null,
  price_cents int not null check (price_cents > 0),
  stock int not null default 0 check (stock >= 0),
  dial text not null default '#1b1b18',
  hand text not null default '#f2e94e',
  created_at timestamptz default now()
);
create table orders (
  id uuid primary key default gen_random_uuid(),
  items jsonb not null,
  total_cents int not null,
  status text not null default 'pending',
  created_at timestamptz default now()
);
alter table products enable row level security;
alter table orders enable row level security;
create policy "todos veem produtos" on products for select using (true);

-- Baixa de estoque atômica: só roda uma vez por pedido pago
create or replace function confirm_order(p_order uuid) returns void
language plpgsql security definer as $$
declare o orders; i jsonb;
begin
  update orders set status = 'paid' where id = p_order and status = 'pending' returning * into o;
  if o.id is null then return; end if;
  for i in select * from jsonb_array_elements(o.items) loop
    update products set stock = greatest(stock - (i->>'qty')::int, 0) where id = (i->>'id')::uuid;
  end loop;
end $$;
revoke execute on function confirm_order(uuid) from public, anon, authenticated;
grant execute on function confirm_order(uuid) to service_role;

insert into products (brand, model, price_cents, stock, dial, hand) values
 ('Rolex','Submariner Date',8990000,3,'#0f2a24','#f2e94e'),
 ('Audemars Piguet','Royal Oak 15500',24500000,1,'#1d2b45','#e8e6dc'),
 ('Omega','Speedmaster Moonwatch',3890000,5,'#141414','#e8e6dc'),
 ('Hublot','Big Bang Unico',11900000,2,'#222018','#f2e94e'),
 ('Cartier','Tank Must',2450000,4,'#efe9d6','#1a1a1a'),
 ('Tissot','PRX Powermatic 80',480000,12,'#2a4a5e','#e8e6dc'),
 ('Breitling','Navitimer B01',5690000,0,'#1a1a1a','#f2e94e'),
 ('Casio G-Shock','GA-2100 CasiOak',89900,25,'#2b2b27','#f2e94e');
