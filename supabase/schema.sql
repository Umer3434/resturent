-- Shola Pizza — Supabase schema (FULL version)
-- Supabase Dashboard > SQL Editor > New query > ye poora paste karo > Run
-- Ye file dobara run karna SAFE hai: data, orders aur Owner row delete nahi hote.
create extension if not exists pgcrypto;

-- ============ TABLES ============
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null, description text default '', price int not null check (price >= 0),
  category text not null default 'Pizzas', image text default '', available boolean not null default true,
  created_at timestamptz default now()
);
alter table public.menu_items add column if not exists sort_order int default 0;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null, customer_name text not null, phone text not null,
  address text not null, items text not null, total int not null check (total >= 0),
  payment_method text not null default 'Cash on Delivery',
  status text not null default 'Received' check (status in ('Received','Confirmed','Preparing','Out for Delivery','Ready for Pickup','Delivered','Picked Up','Cancelled')),
  created_at timestamptz default now()
);
alter table public.orders add column if not exists email text default '';
alter table public.orders add column if not exists order_type text default 'Delivery';
alter table public.orders add column if not exists subtotal int default 0;
alter table public.orders add column if not exists discount int default 0;
alter table public.orders add column if not exists delivery_charge int default 0;
alter table public.orders add column if not exists payment_status text default 'Pending';
alter table public.orders add column if not exists rider_name text default '';
alter table public.orders add column if not exists rider_phone text default '';
alter table public.orders add column if not exists updated_at timestamptz default now();

create table if not exists public.team_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('Owner','Manager','Order Staff','Content Editor')),
  active boolean not null default true, created_at timestamptz default now()
);

create table if not exists public.shop_settings (
  id int primary key check (id = 1), shop_name text default 'Shola Pizza',
  phone text default '0300-0000000', address text default 'Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi',
  opening_hours text default '12 PM – 2 AM'
);
alter table public.shop_settings add column if not exists open_time text default '12:00';
alter table public.shop_settings add column if not exists close_time text default '02:00';
alter table public.shop_settings add column if not exists free_delivery_over int default 2500;
alter table public.shop_settings add column if not exists delivery_areas jsonb default '[{"name":"Gulshan-e-Iqbal","charge":150},{"name":"Gulistan-e-Johar","charge":180},{"name":"North Nazimabad","charge":200},{"name":"PECHS","charge":170},{"name":"Clifton","charge":250}]'::jsonb;
alter table public.shop_settings add column if not exists payments jsonb default '{"cod":true,"jazzcash":false,"easypaisa":false,"card":false}'::jsonb;
alter table public.shop_settings add column if not exists social jsonb default '{"instagram":"","facebook":"","whatsapp":""}'::jsonb;

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  name text not null, description text default '', price int not null default 0,
  image text default '', active boolean not null default true, sort_order int default 0,
  created_at timestamptz default now()
);
create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, discount_percent int not null default 10 check (discount_percent between 1 and 90),
  min_order int not null default 0, usage_limit int, used_count int not null default 0,
  expires_at date, active boolean not null default true, created_at timestamptz default now()
);
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null, rating int not null check (rating between 1 and 5),
  headline text default '', body text not null, order_number text default '',
  status text not null default 'Pending' check (status in ('Pending','Approved','Hidden')),
  reply text default '', created_at timestamptz default now()
);
create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('hero','ticker','chef','gallery','blog')),
  title text not null, subtitle text default '', body text default '', image text default '',
  active boolean not null default true, sort_order int default 0, created_at timestamptz default now()
);
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  phone text default '', order_number text default '', title text not null, body text default '',
  is_read boolean not null default false, created_at timestamptz default now()
);
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(), name text, phone text, message text, created_at timestamptz default now()
);
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(), email text unique not null, created_at timestamptz default now()
);
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(), actor text, action text, detail text, created_at timestamptz default now()
);

-- ============ ROLE HELPERS ============
create or replace function public.is_team() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where user_id = auth.uid() and active);
$$;
create or replace function public.is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where user_id = auth.uid() and active and role = 'Owner');
$$;
create or replace function public.has_role(roles text[]) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where user_id = auth.uid() and active and role = any(roles));
$$;
create or replace function public.can_manage() returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(array['Owner','Manager']);
$$;
create or replace function public.can_orders() returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(array['Owner','Manager','Order Staff']);
$$;
create or replace function public.can_content() returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(array['Owner','Manager','Content Editor']);
$$;

-- ============ RLS ON ============
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.team_members enable row level security;
alter table public.shop_settings enable row level security;
alter table public.deals enable row level security;
alter table public.promo_codes enable row level security;
alter table public.reviews enable row level security;
alter table public.content_items enable row level security;
alter table public.notifications enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.audit_log enable row level security;

-- ============ POLICIES ============
drop policy if exists menu_read on public.menu_items;
create policy menu_read on public.menu_items for select using (true);
drop policy if exists menu_write on public.menu_items;
create policy menu_write on public.menu_items for insert with check (public.can_manage());
drop policy if exists menu_update on public.menu_items;
create policy menu_update on public.menu_items for update using (public.can_orders()) with check (public.can_orders());
drop policy if exists menu_delete on public.menu_items;
create policy menu_delete on public.menu_items for delete using (public.can_manage());

drop policy if exists orders_insert on public.orders;
create policy orders_insert on public.orders for insert with check (true);
drop policy if exists orders_team on public.orders;
create policy orders_team on public.orders for select using (public.can_orders());
drop policy if exists orders_update on public.orders;
create policy orders_update on public.orders for update using (public.can_orders()) with check (public.can_orders());
drop policy if exists orders_delete on public.orders;
create policy orders_delete on public.orders for delete using (public.can_manage());
-- Customer tracking sirf exact order number wale safe function se (neeche), saare orders public nahi
drop policy if exists orders_track on public.orders;

drop policy if exists team_self on public.team_members;
create policy team_self on public.team_members for select using (user_id = auth.uid() or public.is_owner());
drop policy if exists team_owner on public.team_members;
create policy team_owner on public.team_members for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists settings_read on public.shop_settings;
create policy settings_read on public.shop_settings for select using (true);
drop policy if exists settings_write on public.shop_settings;
create policy settings_write on public.shop_settings for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists deals_read on public.deals;
create policy deals_read on public.deals for select using (active or public.can_manage());
drop policy if exists deals_write on public.deals;
create policy deals_write on public.deals for all using (public.can_manage()) with check (public.can_manage());

drop policy if exists promo_read on public.promo_codes;
create policy promo_read on public.promo_codes for select using (true);
drop policy if exists promo_write on public.promo_codes;
create policy promo_write on public.promo_codes for all using (public.can_manage()) with check (public.can_manage());

drop policy if exists reviews_read on public.reviews;
create policy reviews_read on public.reviews for select using (status = 'Approved' or public.can_manage());
drop policy if exists reviews_insert on public.reviews;
create policy reviews_insert on public.reviews for insert with check (status = 'Pending');
drop policy if exists reviews_write on public.reviews;
create policy reviews_write on public.reviews for update using (public.can_manage()) with check (public.can_manage());
drop policy if exists reviews_delete on public.reviews;
create policy reviews_delete on public.reviews for delete using (public.can_manage());

drop policy if exists content_read on public.content_items;
create policy content_read on public.content_items for select using (active or public.can_content());
drop policy if exists content_write on public.content_items;
create policy content_write on public.content_items for all using (public.can_content()) with check (public.can_content());

drop policy if exists notif_read on public.notifications;
create policy notif_read on public.notifications for select using (public.can_orders());
drop policy if exists notif_insert on public.notifications;
create policy notif_insert on public.notifications for insert with check (true);
drop policy if exists notif_update on public.notifications;
create policy notif_update on public.notifications for update using (public.can_orders()) with check (public.can_orders());
drop policy if exists notif_delete on public.notifications;
create policy notif_delete on public.notifications for delete using (public.can_manage());

drop policy if exists contact_insert on public.contact_messages;
create policy contact_insert on public.contact_messages for insert with check (true);
drop policy if exists contact_team on public.contact_messages;
create policy contact_team on public.contact_messages for select using (public.can_manage());
drop policy if exists news_insert on public.newsletter_subscribers;
create policy news_insert on public.newsletter_subscribers for insert with check (true);
drop policy if exists news_team on public.newsletter_subscribers;
create policy news_team on public.newsletter_subscribers for select using (public.can_manage());

drop policy if exists audit_team on public.audit_log;
create policy audit_team on public.audit_log for select using (public.is_owner());
drop policy if exists audit_insert on public.audit_log;
create policy audit_insert on public.audit_log for insert with check (public.is_team());

-- ============ GRANTS (ye na hon to login ke baad bhi data nahi milta) ============
grant usage on schema public to anon, authenticated;
grant select on public.menu_items to anon, authenticated;
grant insert, update, delete on public.menu_items to authenticated;
grant select, insert on public.orders to anon;
grant select, insert, update, delete on public.orders to authenticated;
grant select, insert, update, delete on public.team_members to authenticated;
grant select on public.shop_settings to anon, authenticated;
grant insert, update on public.shop_settings to authenticated;
grant select on public.deals to anon, authenticated;
grant insert, update, delete on public.deals to authenticated;
grant select on public.promo_codes to anon, authenticated;
grant insert, update, delete on public.promo_codes to authenticated;
grant select, insert on public.reviews to anon, authenticated;
grant update, delete on public.reviews to authenticated;
grant select on public.content_items to anon, authenticated;
grant insert, update, delete on public.content_items to authenticated;
grant select, insert, update on public.notifications to anon, authenticated;
grant delete on public.notifications to authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select on public.contact_messages to authenticated;
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select on public.newsletter_subscribers to authenticated;
grant select, insert on public.audit_log to authenticated;

-- ============ SEED (sirf pehli dafa, dobara run par duplicate nahi) ============
insert into public.shop_settings (id) values (1) on conflict (id) do nothing;

insert into public.menu_items (name, description, price, category, image)
select * from (values
 ('Chicken Tikka','Smoky tikka chicken, onions, green chillies, mozzarella.',1199,'Pizzas','https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=640&q=70'),
 ('Chicken Fajita','Fajita chicken, capsicum, onions, fajita sauce.',1249,'Pizzas','https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=640&q=70'),
 ('Pepperoni Feast','Double pepperoni, mozzarella, oregano dust.',1499,'Pizzas','https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=640&q=70'),
 ('Veggie Supreme','Mushrooms, olives, capsicum, sweet corn, onions.',999,'Pizzas','https://images.unsplash.com/photo-1511689660979-10d2b1aada49?auto=format&fit=crop&w=640&q=70'),
 ('BBQ Ranch','BBQ chicken, ranch drizzle, red onions.',1349,'Pizzas','https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=640&q=70'),
 ('Cheese Lovers','Mozzarella, cheddar, parmesan, creamy base.',1099,'Pizzas','https://images.unsplash.com/photo-1548365328-8c6db3220e4c?auto=format&fit=crop&w=640&q=70'),
 ('Garlic Bread','Buttery garlic bread with herbs.',349,'Sides','https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=640&q=70'),
 ('Chicken Wings','6 wings, smoky BBQ glaze.',549,'Sides','https://images.unsplash.com/photo-1608039755401-742074f0548d?auto=format&fit=crop&w=640&q=70'),
 ('Loaded Fries','Cheese sauce, chicken chunks, jalapenos.',499,'Sides','https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=640&q=70'),
 ('Mint Margarita','Fresh mint, lemon, soda. 500ml.',249,'Drinks','https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=640&q=70'),
 ('Cold Drink 1.5L','Chilled soft drink bottle.',220,'Drinks','https://images.unsplash.com/photo-1581636625402-29b2a704ef13?auto=format&fit=crop&w=640&q=70'),
 ('Choco Lava Cake','Warm chocolate cake, molten centre.',399,'Desserts','https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=640&q=70')
) as v(name,description,price,category,image)
where not exists (select 1 from public.menu_items);

insert into public.deals (name, description, price, image, sort_order)
select * from (values
 ('Family Feast','2 Large pizzas + garlic bread + 1.5L drink',2799,'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=640&q=70',1),
 ('Duo Deal','2 Medium pizzas + loaded fries',1999,'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=640&q=70',2),
 ('Solo Treat','1 Small pizza + drink + lava cake',899,'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=640&q=70',3)
) as v(name,description,price,image,sort_order)
where not exists (select 1 from public.deals);

insert into public.promo_codes (code, discount_percent, min_order)
values ('SHOLA10', 10, 0) on conflict (code) do nothing;

insert into public.content_items (type, title, subtitle, body, image, sort_order)
select * from (values
 ('hero','SHOLA HOT. PIZZA PERFECT.','Karachi · Hot & Fresh','Hand-tossed dough, smoky tikka, loaded cheese — delivered hot to your door.','',1),
 ('ticker','ORDER ONLINE ✦ HOT DEALS ✦ FREE DELIVERY OVER RS. 2,500 ✦','','','',1),
 ('chef','Chef Imran','Head Pizza Chef','15 saal ka tajurba, stone-baked perfection.','https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=640&q=70',1),
 ('chef','Chef Ayesha','Dough Specialist','Roz fresh dough, haath se bela hua.','https://images.unsplash.com/photo-1595475207225-428b62bda831?auto=format&fit=crop&w=640&q=70',2),
 ('chef','Chef Bilal','Grill Master','Smoky tikka aur BBQ toppings ke ustaad.','https://images.unsplash.com/photo-1607631568010-a87245c0daf8?auto=format&fit=crop&w=640&q=70',3),
 ('chef','Chef Sana','Dessert Chef','Choco lava cake in ki pehchan hai.','https://images.unsplash.com/photo-1583394293214-28ded15ee548?auto=format&fit=crop&w=640&q=70',4),
 ('gallery','Chicken Tikka','','','https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=640&q=70',1),
 ('gallery','Pepperoni Feast','','','https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=640&q=70',2),
 ('gallery','Family Feast','','','https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=640&q=70',3),
 ('gallery','BBQ Ranch','','','https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=640&q=70',4),
 ('gallery','Choco Lava','','','https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=640&q=70',5),
 ('gallery','Duo Deal','','','https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=640&q=70',6),
 ('blog','Perfect Crust Ka Raaz','Kitchen Stories','Hamara dough 24 ghante ferment hota hai, is liye crust halka aur crispy banta hai.','https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=640&q=70',1),
 ('blog','Tikka Pizza Karachi Style','Menu Stories','Smoky tikka, hari mirch aur loaded cheese — Karachi walon ki pehli pasand.','https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=640&q=70',2)
) as v(type,title,subtitle,body,image,sort_order)
where not exists (select 1 from public.content_items);

insert into public.reviews (customer_name, rating, headline, body, status)
select * from (values
 ('Ahmed R.',5,'Behtreen tikka pizza','Chicken Tikka was smoky and loaded. Delivery in 35 minutes!','Approved'),
 ('Fatima S.',5,'Best crust in Gulshan','Cheese pull was unreal, crust bilkul fresh tha.','Approved'),
 ('Bilal K.',5,'Paisa vasool deal','Family Feast deal is full paisa vasool.','Approved')
) as v(customer_name,rating,headline,body,status)
where not exists (select 1 from public.reviews);

-- Owner pehle se set hai. Naye team member ke liye koi dashboard user nahi banana:
-- Owner website ke Team & Roles page se invite link banata hai, member usi link se
-- apna password set karta hai aur authenticator QR scan karta hai.

-- ============ CUSTOMER ACCOUNTS (addresses + favourites) ============
create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text default 'Home', address text not null, area text default '', phone text default '',
  created_at timestamptz default now()
);
create table if not exists public.favourites (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_name text not null, created_at timestamptz default now(),
  primary key (user_id, item_name)
);
alter table public.customer_addresses enable row level security;
alter table public.favourites enable row level security;
drop policy if exists addr_own on public.customer_addresses;
create policy addr_own on public.customer_addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists fav_own on public.favourites;
create policy fav_own on public.favourites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.customer_addresses to authenticated;
grant select, insert, update, delete on public.favourites to authenticated;

-- ============ SAFE CUSTOMER FUNCTIONS (tracking + notifications) ============
-- Customer sirf apna exact order number de kar status dekh sakta hai, doosron ke orders nahi.
drop function if exists public.track_order(text);
create or replace function public.track_order(p_order_number text)
returns table(order_number text, customer_name text, items text, total int, status text, payment_method text, created_at timestamptz, rider_name text, rider_phone text)
language sql stable security definer set search_path = public as $$
  select order_number, customer_name, items, total, status, payment_method, created_at, rider_name, rider_phone
  from public.orders where order_number = upper(trim(p_order_number)) limit 1;
$$;
grant execute on function public.track_order(text) to anon, authenticated;

create or replace function public.my_notifications(p_phone text)
returns table(id uuid, order_number text, title text, body text, is_read boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select id, order_number, title, body, is_read, created_at
  from public.notifications where phone = trim(p_phone) order by created_at desc limit 50;
$$;
grant execute on function public.my_notifications(text) to anon, authenticated;

create or replace function public.mark_notifications_read(p_phone text)
returns void language sql security definer set search_path = public as $$
  update public.notifications set is_read = true where phone = trim(p_phone) and not is_read;
$$;
grant execute on function public.mark_notifications_read(text) to anon, authenticated;


-- ============ v6 FIXES (re-run this whole file once) ============
-- Full status list incl. pickup flow
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('Received','Confirmed','Preparing','Out for Delivery','Ready for Pickup','Delivered','Picked Up','Cancelled'));
-- Logged-in customer can read own orders (account history)
drop policy if exists orders_own_email on public.orders;
create policy orders_own_email on public.orders for select
  using (email <> '' and lower(email) = lower(coalesce(auth.jwt() ->> 'email','')));
-- track_order also returns order_type (pickup steps) — replaces old function
drop function if exists public.track_order(text);
create function public.track_order(p_order_number text)
returns table(order_number text, customer_name text, items text, total int, status text, payment_method text, created_at timestamptz, rider_name text, rider_phone text, order_type text)
language sql stable security definer set search_path = public as $$
  select order_number, customer_name, items, total, status, payment_method, created_at, rider_name, rider_phone, order_type
  from public.orders where order_number = upper(trim(p_order_number)) limit 1;
$$;
grant execute on function public.track_order(text) to anon, authenticated;
-- Promo usage counter (called after a successful order)
drop function if exists public.use_promo(text);
create or replace function public.use_promo(p_code text)
returns void language sql security definer set search_path = public as $$
  update public.promo_codes set used_count = used_count + 1
  where code = upper(trim(p_code)) and active and (usage_limit is null or used_count < usage_limit);
$$;
grant execute on function public.use_promo(text) to anon, authenticated;
-- Deal tag / old price for card-exact home deals
alter table public.deals add column if not exists tag text default '';
alter table public.deals add column if not exists old_price int default 0;
-- Fix old seed values to card values ONLY if still untouched seed data
update public.deals set name='Duo Deal', description='2 Medium pizzas + loaded fries — perfect for two.', price=2199, tag='Save Rs. 700', old_price=2899, sort_order=1 where name='Family Feast' and price=2799;
update public.deals set name='Family Feast', description='2 Large pizzas + garlic bread + 1.5L drink for the whole family.', price=3499, tag='Most Popular', old_price=4599, sort_order=2 where name='Duo Deal' and price=1999;
update public.deals set name='Lunch Rush', description='1 Small pizza + drink, every day from 12 to 4.', price=799, tag='12–4 PM', old_price=1099, sort_order=3 where name='Solo Treat' and price=899;
update public.menu_items set name='BBQ Chicken', description='Char-grilled BBQ chicken, red onions, smoky sauce.', price=1249 where name='Chicken Fajita' and price=1249;
update public.menu_items set name='Pepperoni Blast', price=1399 where name='Pepperoni Feast' and price=1499;
update public.menu_items set name='Veggie Supreme', price=1049 where name='Veggie Supreme' and price=999;
update public.menu_items set name='Classic Margherita', description='San Marzano tomato, fresh mozzarella, basil.', price=899 where name='BBQ Ranch' and price=1349;
update public.menu_items set name='Shola Special', description='Tikka, fajita, olives, jalapenos, double cheese.', price=1499 where name='Cheese Lovers' and price=1099;
update public.content_items set title='Chef Bilal Ahmed', subtitle='Head Pizza Chef', body='' where type='chef' and title='Chef Imran';
update public.content_items set title='Chef Areeba Khan', subtitle='Dough & Fermentation', body='' where type='chef' and title='Chef Ayesha';
update public.content_items set title='Chef Daniyal Sheikh', subtitle='Grill & Tikka Specialist', body='' where type='chef' and title='Chef Bilal';
update public.content_items set title='Chef Mahnoor Fatima', subtitle='Pastas & Sides', body='' where type='chef' and title='Chef Sana';
update public.content_items set title='Why our dough rests for 24 hours', subtitle='December 18, 2026', body='Slow fermentation is the secret behind our light, blistered crust. Here is what happens in those 24 hours.' where type='blog' and title='Perfect Crust Ka Raaz';
update public.content_items set title='Chicken Tikka pizza: Karachi''s own classic', subtitle='December 10, 2026', body='Smoky tikka, green chillies and loaded cheese — how Karachi made this pizza its own.' where type='blog' and title='Tikka Pizza Karachi Style';
update public.shop_settings set delivery_areas='[{"name":"Gulshan-e-Iqbal","charge":150},{"name":"Gulistan-e-Johar","charge":200},{"name":"PECHS","charge":250},{"name":"North Nazimabad","charge":250},{"name":"Clifton/DHA","charge":350}]'::jsonb
  where id=1 and delivery_areas::text like '%"charge": 180%';
insert into public.promo_codes (code, discount_percent, min_order) values ('SHOLA10',10,0) on conflict (code) do nothing;

-- v6 audit: customers can read own reviews (incl. Pending) for their orders
drop policy if exists reviews_own_orders on public.reviews;
create policy reviews_own_orders on public.reviews for select
  using (order_number in (select order_number from public.orders where email = auth.jwt() ->> 'email'));

-- Verified review submission: guest proves order number + phone, order must be Delivered/Picked Up, one review per order, Pending admin approval
drop function if exists public.submit_review(text,text,text,int,text,text);
create or replace function public.submit_review(p_order_number text, p_phone text, p_name text, p_rating int, p_headline text, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders%rowtype;
begin
  select * into o from public.orders where order_number = upper(trim(p_order_number)) limit 1;
  if not found then raise exception 'Order not found. Please check the order number.'; end if;
  if regexp_replace(o.phone, '\D', '', 'g') <> regexp_replace(coalesce(p_phone,''), '\D', '', 'g')
     and right(regexp_replace(o.phone, '\D', '', 'g'), 10) <> right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 10)
  then raise exception 'Phone number does not match this order.'; end if;
  if o.status not in ('Delivered','Picked Up') then raise exception 'You can review after your order is delivered.'; end if;
  if exists (select 1 from public.reviews where order_number = o.order_number) then raise exception 'A review for this order was already submitted.'; end if;
  if p_rating < 1 or p_rating > 5 or length(trim(coalesce(p_body,''))) < 3 then raise exception 'Please add a rating and a few words.'; end if;
  insert into public.reviews (customer_name, rating, headline, body, order_number, status)
  values (coalesce(nullif(trim(p_name),''), o.customer_name), p_rating, coalesce(p_headline,''), trim(p_body), o.order_number, 'Pending');
end $$;
grant execute on function public.submit_review(text,text,text,int,text,text) to anon, authenticated;

-- ============ v10 FIXES (re-run this whole file once) ============
-- Correct photos: gender/name-matched chefs, name-matched menu items.
-- Guarded by the old wrong image IDs, so admin-chosen photos are not overwritten.
update public.content_items set image='https://images.pexels.com/photos/8629122/pexels-photo-8629122.jpeg?auto=compress&cs=tinysrgb&w=640'
  where type='chef' and title in ('Chef Bilal Ahmed','Chef Imran') and image like '%photo-1577219491135-ce391730fb2c%';
update public.content_items set image='https://images.pexels.com/photos/31065398/pexels-photo-31065398.jpeg?auto=compress&cs=tinysrgb&w=640'
  where type='chef' and title in ('Chef Areeba Khan','Chef Ayesha') and image like '%photo-1595475207225-428b62bda831%';
update public.content_items set image='https://images.pexels.com/photos/4253302/pexels-photo-4253302.jpeg?auto=compress&cs=tinysrgb&w=640'
  where type='chef' and title in ('Chef Daniyal Sheikh','Chef Bilal') and image like '%photo-1607631568010-a87245c0daf8%';
update public.content_items set image='https://images.pexels.com/photos/4920541/pexels-photo-4920541.jpeg?auto=compress&cs=tinysrgb&w=640'
  where type='chef' and title in ('Chef Mahnoor Fatima','Chef Sana') and image like '%photo-1583394293214-28ded15ee548%';
-- Daniyal row may also carry the sample male-portrait ID:
update public.content_items set image='https://images.pexels.com/photos/4253302/pexels-photo-4253302.jpeg?auto=compress&cs=tinysrgb&w=640'
  where type='chef' and title='Chef Daniyal Sheikh' and image like '%photo-1583394293214-28ded15ee548%';
update public.content_items set image='https://images.pexels.com/photos/4920541/pexels-photo-4920541.jpeg?auto=compress&cs=tinysrgb&w=640'
  where type='chef' and title='Chef Mahnoor Fatima' and image like '%photo-1607631568010-a87245c0daf8%';
update public.menu_items set image='https://images.pexels.com/photos/6170675/pexels-photo-6170675.jpeg?auto=compress&cs=tinysrgb&w=640'
  where name in ('Garlic Bread','Cheesy Garlic Bread') and image like '%photo-1573140247632-f8fd74997d5c%';
update public.menu_items set image='https://images.pexels.com/photos/29839587/pexels-photo-29839587.jpeg?auto=compress&cs=tinysrgb&w=640'
  where name='BBQ Chicken' and (image like '%photo-1574071318508-1cdbab80d002%' or image like '%photo-1604382354936-07c5d9983bd3%');
update public.menu_items set image='https://images.pexels.com/photos/19102880/pexels-photo-19102880.jpeg?auto=compress&cs=tinysrgb&w=640'
  where name='Classic Margherita' and image like '%photo-1604382354936-07c5d9983bd3%';
update public.menu_items set image='https://images.pexels.com/photos/4042014/pexels-photo-4042014.jpeg?auto=compress&cs=tinysrgb&w=640'
  where name='Shola Special' and image like '%photo-1548365328-8c6db3220e4c%';
update public.menu_items set image='https://images.pexels.com/photos/5175578/pexels-photo-5175578.jpeg?auto=compress&cs=tinysrgb&w=640'
  where name='Chicken Alfredo Pasta' and image like '%photo-1621996346565-e3dbc646d9a9%';
update public.menu_items set image='https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=640&q=70'
  where name='Tikka Masala Pasta' and image like '%photo-1563379926898-05f4575a45d8%';

-- v11: profile name/phone/address live in auth user_metadata (no schema change needed);
-- images are right-sized in the app (optimizeImage), DB URLs above reduced to w=640.

-- v16: team member display name (admin header/greeting/team list mein naam, poori email nahi).
-- Code name ke baghair bhi chalta hai (Google/profile naam ya email se saaf naam), ye column sirf behtar hai.
alter table public.team_members add column if not exists name text;

-- ============ v17: team invites + dashboard ============
-- Owner Team page se invite banata hai; member invite wali email se login kare to
-- claim_team_invite() usay wahi role de deta hai. Phir member apna password khud
-- set karta hai (must_set_password) aur authenticator QR lazmi setup hota hai.
alter table public.team_members add column if not exists must_set_password boolean not null default false;
create table if not exists public.team_invites (
  id uuid primary key default gen_random_uuid(),
  email text unique not null, name text default '',
  role text not null check (role in ('Manager','Order Staff','Content Editor')),
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  invited_by text default '', expires_at timestamptz default now() + interval '7 days',
  created_at timestamptz default now(), accepted_at timestamptz
);
alter table public.team_invites enable row level security;
drop policy if exists invites_owner on public.team_invites;
create policy invites_owner on public.team_invites for all using (public.is_owner()) with check (public.is_owner());
grant select, insert, update, delete on public.team_invites to authenticated;

create or replace function public.claim_team_invite()
returns boolean language plpgsql security definer set search_path = public as $$
declare inv public.team_invites%rowtype; my_email text;
begin
  my_email := lower(coalesce(auth.jwt() ->> 'email',''));
  if auth.uid() is null or my_email = '' then return false; end if;
  -- Pehle se active member hai to kuch nahi karna (Owner bhi mehfooz).
  if exists (select 1 from public.team_members where user_id = auth.uid() and active) then return false; end if;
  select * into inv from public.team_invites
   where lower(email) = my_email and status = 'pending' and expires_at > now()
   order by created_at desc limit 1;
  if not found then return false; end if;
  insert into public.team_members (user_id, email, role, active, name, must_set_password)
  values (auth.uid(), my_email, inv.role, true, nullif(trim(inv.name),''), true)
  on conflict (user_id) do update
    set role = excluded.role, active = true,
        name = coalesce(excluded.name, public.team_members.name),
        must_set_password = true;
  update public.team_invites set status = 'accepted', accepted_at = now() where id = inv.id;
  insert into public.audit_log (actor, action, detail) values (my_email, 'Team invite accepted', inv.role);
  return true;
end $$;
grant execute on function public.claim_team_invite() to authenticated;

create or replace function public.complete_team_password_setup()
returns void language sql security definer set search_path = public as $$
  update public.team_members set must_set_password = false where user_id = auth.uid();
$$;
grant execute on function public.complete_team_password_setup() to authenticated;

-- ============ v18: direct team invite LINK (site se hi) ============
-- Owner Team page se invite banata hai, copyable link milta hai, member ko bhejta hai.
-- Link mein random token hai; database mein sirf uska SHA-256 hash save hota hai.
-- Token 7 din valid, sirf ek dafa use hota hai, aur sirf invite wali email ke liye.
create extension if not exists pgcrypto;
alter table public.team_invites add column if not exists token_hash text;
create unique index if not exists team_invites_token_hash_idx
  on public.team_invites(token_hash) where token_hash is not null;

create or replace function public.create_team_invite(p_name text, p_email text, p_role text)
returns table(invite_id uuid, invite_token text, invite_email text, invite_role text, invite_expires_at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_email text := lower(trim(coalesce(p_email,'')));
  v_token text;
  v_id uuid;
  v_expires timestamptz := now() + interval '7 days';
begin
  if not public.is_owner() then raise exception 'Sirf Owner invite bana sakta hai'; end if;
  if v_email = '' or position('@' in v_email) = 0 then raise exception 'Sahi email likhein'; end if;
  if p_role not in ('Manager','Order Staff','Content Editor') then raise exception 'Sahi role chunein'; end if;
  if exists (select 1 from public.team_members where lower(email)=v_email and active) then
    raise exception 'Ye email pehle se team member hai';
  end if;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.team_invites(email,name,role,status,invited_by,expires_at,accepted_at,token_hash)
  values(v_email, trim(coalesce(p_name,'')), p_role, 'pending',
         lower(coalesce(auth.jwt()->>'email','')), v_expires, null,
         encode(extensions.digest(v_token,'sha256'),'hex'))
  on conflict(email) do update
    set name=excluded.name, role=excluded.role, status='pending',
        invited_by=excluded.invited_by, expires_at=excluded.expires_at,
        accepted_at=null, token_hash=excluded.token_hash
  returning id into v_id;
  insert into public.audit_log(actor,action,detail)
  values(lower(coalesce(auth.jwt()->>'email','')),'Team invite link created',v_email||' · '||p_role);
  return query select v_id, v_token, v_email, p_role, v_expires;
end $$;
revoke all on function public.create_team_invite(text,text,text) from public, anon;
grant execute on function public.create_team_invite(text,text,text) to authenticated;

-- Link khulne par member ko sirf naam/email/role dikhana hai; token/hash wapas nahi jata.
create or replace function public.get_team_invite(p_token text)
returns table(invite_name text, invite_email text, invite_role text, invite_expires_at timestamptz)
language sql security definer set search_path = public, extensions as $$
  select name, email, role, expires_at
  from public.team_invites
  where token_hash = encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex')
    and status='pending' and expires_at > now()
  limit 1;
$$;
revoke all on function public.get_team_invite(text) from public;
grant execute on function public.get_team_invite(text) to anon, authenticated;

-- Password set/login ke baad token claim: email match lazmi, invite atomically accepted.
create or replace function public.claim_team_invite_token(p_token text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare inv public.team_invites%rowtype; my_email text;
begin
  my_email := lower(coalesce(auth.jwt()->>'email',''));
  if auth.uid() is null or my_email='' then raise exception 'Pehle invite wali email se account banayein/login karein'; end if;
  if exists (select 1 from public.team_members where user_id=auth.uid() and active) then
    raise exception 'Ye account pehle se team member hai';
  end if;
  update public.team_invites
     set status='accepted', accepted_at=now(), token_hash=null
   where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex')
     and status='pending' and expires_at>now() and lower(email)=my_email
   returning * into inv;
  if not found then raise exception 'Invite link galat, expire, use ho chuka, ya email match nahi karti'; end if;
  insert into public.team_members(user_id,email,role,active,name,must_set_password)
  values(auth.uid(),my_email,inv.role,true,nullif(trim(inv.name),''),false)
  on conflict(user_id) do update
    set email=excluded.email, role=excluded.role, active=true,
        name=coalesce(excluded.name,public.team_members.name), must_set_password=false;
  insert into public.audit_log(actor,action,detail)
  values(my_email,'Team invite link accepted',inv.role);
  return inv.role;
end $$;
revoke all on function public.claim_team_invite_token(text) from public, anon;
grant execute on function public.claim_team_invite_token(text) to authenticated;
