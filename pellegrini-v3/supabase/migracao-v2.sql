-- Rode no SQL Editor do Supabase (uma vez)
alter table products
  add column if not exists ref text,
  add column if not exists case_mm int,
  add column if not exists movement text,
  add column if not exists condition text default 'Novo',
  add column if not exists image_url text;

update products set case_mm=41, movement='Automático'  where model='Submariner Date';
update products set case_mm=41, movement='Automático'  where model='Royal Oak 15500';
update products set case_mm=42, movement='Manual'      where model='Speedmaster Moonwatch';
update products set case_mm=42, movement='Automático'  where model='Big Bang Unico';
update products set movement='Quartzo'                 where model='Tank Must';
update products set case_mm=40, movement='Automático'  where model='PRX Powermatic 80';
update products set case_mm=43, movement='Automático'  where model='Navitimer B01';
update products set case_mm=45, movement='Quartzo'     where model='GA-2100 CasiOak';
