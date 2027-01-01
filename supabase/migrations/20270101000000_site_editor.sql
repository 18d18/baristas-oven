-- The Barista's Oven: editable site content, gallery and image storage.
--
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again: tables, policies and bucket are created only if missing,
-- and gallery rows are seeded only if they do not exist yet.

-- ---------------------------------------------------------------------------
-- 1. Editable text and fixed photo slots
--    key looks like 'hero.title' (text) or 'image:heroPastry' (photo URL).
-- ---------------------------------------------------------------------------
create table if not exists public.site_content (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

drop policy if exists "Anyone can read site content" on public.site_content;
create policy "Anyone can read site content"
  on public.site_content for select
  to anon, authenticated
  using (true);

drop policy if exists "Signed-in owner can change site content" on public.site_content;
create policy "Signed-in owner can change site content"
  on public.site_content for all
  to authenticated
  using (true)
  with check (true);

-- ---------------------------------------------------------------------------
-- 2. Gallery items shown in the "Bakes & Brews Gallery" section
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_items (
  id text primary key,
  sort_order integer not null default 0,
  title text not null,
  category text not null check (category in ('Coffee & Drinks', 'Pastries & Cakes', 'Ann at Work')),
  short_desc text not null default '',
  full_desc text not null default '',
  image_url text not null default '',
  dark_card boolean not null default false,
  icon_type text not null default 'pastry',
  created_at timestamptz not null default now()
);

alter table public.portfolio_items enable row level security;

drop policy if exists "Anyone can read portfolio items" on public.portfolio_items;
create policy "Anyone can read portfolio items"
  on public.portfolio_items for select
  to anon, authenticated
  using (true);

drop policy if exists "Signed-in owner can change portfolio items" on public.portfolio_items;
create policy "Signed-in owner can change portfolio items"
  on public.portfolio_items for all
  to authenticated
  using (true)
  with check (true);

-- Table grants (this project does not give new tables to anon/authenticated by default).
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
grant select on public.portfolio_items to anon, authenticated;
grant insert, update, delete on public.portfolio_items to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Storage bucket for photos uploaded from the admin page
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('site-images', 'site-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Anyone can view site images" on storage.objects;
create policy "Anyone can view site images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'site-images');

drop policy if exists "Signed-in owner can upload site images" on storage.objects;
create policy "Signed-in owner can upload site images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'site-images');

drop policy if exists "Signed-in owner can update site images" on storage.objects;
create policy "Signed-in owner can update site images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'site-images')
  with check (bucket_id = 'site-images');

drop policy if exists "Signed-in owner can delete site images" on storage.objects;
create policy "Signed-in owner can delete site images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'site-images');

-- ---------------------------------------------------------------------------
-- 4. Seed the existing gallery so the site looks the same after setup.
--    The site loads gallery items from this table once Supabase is connected.
-- ---------------------------------------------------------------------------
insert into public.portfolio_items
  (id, sort_order, title, category, short_desc, full_desc, image_url, dark_card, icon_type)
values
  ('mocha', 0, 'Mocha', 'Coffee & Drinks', 'Rich espresso blended with chocolate and topped with silky latte art.', 'Balanced 18g–20g espresso shot swirled with smooth dark chocolate and steamed milk microfoam for a velvety finish.', 'images/latte-images/mocha.jpeg', true, 'coffee'),
  ('oreo-milkshake', 1, 'Oreo Milkshake', 'Coffee & Drinks', 'Creamy blended milkshake loaded with crushed Oreo cookies.', 'Cold, thick, and indulgent — a café favorite blended smooth with cookies and finished with extra crumble on top.', 'images/latte-images/oreo-milkshake.jpeg', true, 'coffee'),
  ('strawberry-ice-tea', 2, 'Strawberry Iced Tea', 'Coffee & Drinks', 'Refreshing chilled iced tea infused with sweet strawberry notes.', 'Bright, crisp, and lightly sweetened — brewed fresh and poured over ice with a mint garnish for warm Nairobi afternoons.', 'images/latte-images/strawberry-ice-tea.jpeg', true, 'coffee'),
  ('cinnamon-rolls', 3, 'Warm Cinnamon Rolls', 'Pastries & Cakes', 'Pillow-soft enriched dough swirled with spiced brown sugar and glaze.', 'Hand-rolled from enriched brioche-style dough, generously layered with cinnamon-brown sugar butter, and baked until lightly golden.', 'images/pastry-and-baking-images/cinnamon-rolls.jpeg', false, 'pastry'),
  ('classic-iced-cake', 4, 'Classic Iced Cake', 'Pastries & Cakes', 'Moist celebration sponge finished with smooth piped icing.', 'Decorated with balanced sweetness, clean borders, and thoughtful lettering tailored for birthdays and special milestones.', 'images/pastry-and-baking-images/classic-iced-cake.jpeg', false, 'cake'),
  ('marble-cake', 5, 'Marble Cake', 'Pastries & Cakes', 'Soft swirled loaf combining rich flavor layers in every slice.', 'Tender crumb baked to an even rise with beautiful marbled swirls — ideal alongside a hot cup of espresso or cappuccino.', 'images/pastry-and-baking-images/marble-cake.jpeg', false, 'cake'),
  ('cake-pieces', 6, 'Cake Pieces', 'Pastries & Cakes', 'Freshly sliced tray of colorful marbled cake squares.', 'Portioned cleanly for tea time, events, and tasting boxes so every bite delivers soft, balanced sponge.', 'images/pastry-and-baking-images/cake-pieces.jpeg', false, 'cake'),
  ('cookies', 7, 'Freshly Baked Cookies', 'Pastries & Cakes', 'Golden-baked cookies with crisp edges and soft centers.', 'Small-batch tray baked evenly for a comforting crunch and warm aroma straight from the oven.', 'images/pastry-and-baking-images/cookies.jpeg', false, 'pastry'),
  ('ann-baking', 8, 'Baking', 'Ann at Work', 'Fresh tray of golden soft buns straight out of the oven.', 'Capturing the joy of baking — presenting a full batch of evenly baked, fluffy buns during pastry training.', 'images/Ann-images/brushing.jpeg', false, 'pastry'),
  ('ann-brushing-buns', 9, 'Brushing Buns', 'Ann at Work', 'Finishing warm buns with a glossy glaze by hand.', 'Attention to detail at every step — brushing freshly baked buns so they come out soft, fragrant, and golden.', 'images/Ann-images/Ann-brushing-buns.jpeg', false, 'pastry'),
  ('ann-coffee-making', 10, 'Making Coffee', 'Ann at Work', 'Free-pouring silky microfoam into a freshly pulled espresso.', 'Focused precision behind the espresso bar, controlling pitcher angle and flow rate for clean latte art.', 'images/Ann-images/Ann-coffee-making.jpeg', true, 'coffee'),
  ('ann-in-baking-gown', 11, 'In Baking Gown', 'Ann at Work', 'Ready in chef whites during pastry & baking training.', 'Formal pastry fundamentals trained at Beacon Institute — combining kitchen discipline with creative flair.', 'images/Ann-images/Ann-in-baking-gown.jpeg', false, 'cake'),
  ('ann-barista-bar', 12, 'At the Barista Bar', 'Ann at Work', 'All smiles behind the coffee bar preparing daily pours.', 'Hospitality meets craft — welcoming every guest with warmth, energy, and a well-crafted cup.', 'images/Ann-images/Ann-smiling-while-at-barista-bar-section.jpeg', true, 'coffee')
on conflict (id) do nothing;
