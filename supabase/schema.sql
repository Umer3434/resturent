-- Shola Pizza — Supabase schema
-- Supabase Dashboard > SQL Editor > New query > ye poora paste karo > Run
create extension if not exists pgcrypto;

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null, description text default '', price int not null check (price >= 0),
  category text not null default 'Pizzas', image text default '', available boolean not null default true,
  created_at timestamptz default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null, customer_name text not null, phone text not null,
  address text not null, items text not null, total int not null check (total >= 0),
  payment_method text not null default 'Cash on Delivery',
  status text not null default 'Received' check (status in ('Received','Confirmed','Preparing','Out for Delivery','Delivered','Cancelled')),
  created_at timestamptz default now()
);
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
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(), name text, phone text, message text, created_at timestamptz default now()
);
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(), email text unique not null, created_at timestamptz default now()
);
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(), actor text, action text, detail text, created_at timestamptz default now()
);

-- Helper: current user team member hai?
create or replace function public.is_team() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where user_id = auth.uid() and active);
$$;
create or replace function public.is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where user_id = auth.uid() and active and role = 'Owner');
$$;

alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.team_members enable row level security;
alter table public.shop_settings enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.audit_log enable row level security;

-- Menu: sab dekh sakte hain, sirf team change kar sakti hai
drop policy if exists menu_read on public.menu_items;
create policy menu_read on public.menu_items for select using (true);
drop policy if exists menu_write on public.menu_items;
create policy menu_write on public.menu_items for all using (public.is_team()) with check (public.is_team());

-- Orders: guest order place kar sakta hai, dekhna/change sirf team
drop policy if exists orders_insert on public.orders;
create policy orders_insert on public.orders for insert with check (true);
drop policy if exists orders_team on public.orders;
create policy orders_team on public.orders for select using (public.is_team());
drop policy if exists orders_update on public.orders;
create policy orders_update on public.orders for update using (public.is_team()) with check (public.is_team());

-- Team: apni row dekh sakta hai, Owner sab manage karta hai
drop policy if exists team_self on public.team_members;
create policy team_self on public.team_members for select using (user_id = auth.uid() or public.is_owner());
drop policy if exists team_owner on public.team_members;
create policy team_owner on public.team_members for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists settings_read on public.shop_settings;
create policy settings_read on public.shop_settings for select using (true);
drop policy if exists settings_write on public.shop_settings;
create policy settings_write on public.shop_settings for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists contact_insert on public.contact_messages;
create policy contact_insert on public.contact_messages for insert with check (true);
drop policy if exists contact_team on public.contact_messages;
create policy contact_team on public.contact_messages for select using (public.is_team());
drop policy if exists news_insert on public.newsletter_subscribers;
create policy news_insert on public.newsletter_subscribers for insert with check (true);
drop policy if exists news_team on public.newsletter_subscribers;
create policy news_team on public.newsletter_subscribers for select using (public.is_team());
drop policy if exists audit_team on public.audit_log;
create policy audit_team on public.audit_log for select using (public.is_owner());

insert into public.shop_settings (id) values (1) on conflict (id) do nothing;

-- Sample menu (sirf pehli dafa)
insert into public.menu_items (name, description, price, category, image)
select * from (values
 ('Chicken Tikka','Smoky tikka chicken, onions, green chillies, mozzarella.',1199,'Pizzas','https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80'),
 ('Chicken Fajita','Fajita chicken, capsicum, onions, fajita sauce.',1249,'Pizzas','https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80'),
 ('Pepperoni Feast','Double pepperoni, mozzarella, oregano dust.',1499,'Pizzas','https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=80'),
 ('Veggie Supreme','Mushrooms, olives, capsicum, sweet corn, onions.',999,'Pizzas','https://images.unsplash.com/photo-1511689660979-10d2b1aada49?auto=format&fit=crop&w=900&q=80'),
 ('BBQ Ranch','BBQ chicken, ranch drizzle, red onions.',1349,'Pizzas','https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=900&q=80'),
 ('Cheese Lovers','Mozzarella, cheddar, parmesan, creamy base.',1099,'Pizzas','https://images.unsplash.com/photo-1548365328-8c6db3220e4c?auto=format&fit=crop&w=900&q=80'),
 ('Garlic Bread','Buttery garlic bread with herbs.',349,'Sides','https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=900&q=80'),
 ('Chicken Wings','6 wings, smoky BBQ glaze.',549,'Sides','https://images.unsplash.com/photo-1608039755401-742074f0548d?auto=format&fit=crop&w=900&q=80'),
 ('Loaded Fries','Cheese sauce, chicken chunks, jalapenos.',499,'Sides','https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=80'),
 ('Mint Margarita','Fresh mint, lemon, soda. 500ml.',249,'Drinks','https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=900&q=80'),
 ('Cold Drink 1.5L','Chilled soft drink bottle.',220,'Drinks','https://images.unsplash.com/photo-1581636625402-29b2a704ef13?auto=format&fit=crop&w=900&q=80'),
 ('Choco Lava Cake','Warm chocolate cake, molten centre.',399,'Desserts','https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80')
) as v(name,description,price,category,image)
where not exists (select 1 from public.menu_items);

-- ============================================================
-- PEHLA OWNER BANANA (schema run karne ke BAAD ye steps):
-- 1) Supabase > Authentication > Users > Add user
--    Apni email + strong password (12+ characters) dalo, "Auto Confirm" ON karo.
-- 2) Us user ki UUID copy karo, phir neeche wali line mein
--    UUID aur email badal kar sirf ye line run karo:
-- insert into public.team_members (user_id, email, role)
-- values ('YAHAN-USER-UUID', 'tumhari@email.com', 'Owner');
-- 3) Website par /admin kholo, login karo, authenticator QR scan karke
--    two-step verification lazmi setup karo.
-- ============================================================
