-- Rode UMA vez no SQL Editor do Supabase.
-- Antes: Authentication > Users > Add user (seu e-mail e senha, marque "Auto Confirm").
-- Depois: troque SEU_EMAIL@exemplo.com na última linha pelo e-mail que você cadastrou.

-- 1) Galeria: lista de fotos por peça (a primeira é a capa)
alter table products add column if not exists images text[] not null default '{}';
update products set images = array[image_url] where image_url is not null and images = '{}';

-- 2) Quem é admin
create table if not exists admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table admins enable row level security;
create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as
$$ select exists (select 1 from admins where user_id = auth.uid()) $$;
grant execute on function is_admin() to anon, authenticated;

-- 3) Só admin cadastra, altera e apaga peças (o público continua só lendo)
create policy "admin insere produtos" on products for insert with check (is_admin());
create policy "admin altera produtos" on products for update using (is_admin()) with check (is_admin());
create policy "admin apaga produtos"  on products for delete using (is_admin());

-- 4) Bucket de fotos: leitura pública, envio só do admin
insert into storage.buckets (id, name, public) values ('relogios', 'relogios', true) on conflict (id) do nothing;
create policy "fotos publicas"      on storage.objects for select using (bucket_id = 'relogios');
create policy "admin envia fotos"   on storage.objects for insert with check (bucket_id = 'relogios' and is_admin());
create policy "admin altera fotos"  on storage.objects for update using (bucket_id = 'relogios' and is_admin());
create policy "admin apaga fotos"   on storage.objects for delete using (bucket_id = 'relogios' and is_admin());

-- 5) Torna o seu usuário admin
insert into admins (user_id) select id from auth.users where email = 'SEU_EMAIL@exemplo.com';
