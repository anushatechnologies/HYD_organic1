-- Hyd Organic Supabase Schema (01_schema.sql)
create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  preferred_pincode text default '500033',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.serviceable_locations (
  pincode text primary key check (pincode ~ '^\d{6}$'),
  area text not null,
  zone text not null,
  delivery_eta text not null,
  serviceable boolean not null default true,
  min_order_free_delivery integer not null default 499 check (min_order_free_delivery >= 0),
  standard_delivery_fee integer not null default 39 check (standard_delivery_fee >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.delivery_slots (
  id text primary key,
  day_label text not null check (day_label in ('Today', 'Tomorrow')),
  date_label text not null,
  time_range text not null,
  tag text not null check (tag in ('Early Morning', 'Mid-Day', 'Evening')),
  available boolean not null default true,
  fee integer not null default 0 check (fee >= 0),
  sort_order integer not null default 0
);

create table if not exists public.categories (
  id text primary key,
  slug text not null unique,
  name text not null,
  local_subtitle text not null,
  description text not null,
  image text not null,
  accent_color text not null default '#E2EBD4',
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  local_name text,
  category_slug text not null references public.categories(slug) on update cascade,
  short_description text not null,
  description text not null,
  images jsonb not null default '[]'::jsonb,
  default_variant_id text,
  tags text[] not null default '{}',
  ingredients text[] not null default '{}',
  nutrition jsonb not null default '[]'::jsonb,
  sourcing jsonb not null default '{}'::jsonb,
  storage_tips text not null,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_seasonal boolean not null default false,
  harvested_today boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  weight_label text not null,
  price integer not null check (price > 0),
  mrp integer not null check (mrp >= price),
  in_stock boolean not null default true,
  stock_qty integer not null default 100 check (stock_qty >= 0),
  sku text not null unique,
  sort_order integer not null default 0
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'fk_products_default_variant'
  ) then
    alter table public.products
      add constraint fk_products_default_variant
      foreign key (default_variant_id) references public.product_variants(id)
      deferrable initially deferred;
  end if;
end $$;

create table if not exists public.promo_codes (
  code text primary key,
  description text not null,
  discount_type text not null check (discount_type in ('percent', 'flat')),
  value integer not null check (value > 0),
  min_order integer not null default 0 check (min_order >= 0),
  max_discount integer check (max_discount is null or max_discount > 0),
  is_active boolean not null default true,
  expires_at timestamptz
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (label in ('Home', 'Work', 'Other')),
  recipient_name text not null,
  phone text not null,
  flat_door text not null,
  street_colony text not null,
  landmark text,
  area text not null,
  city text not null default 'Hyderabad',
  pincode text not null references public.serviceable_locations(pincode),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_addresses_one_default_per_user
  on public.addresses(user_id)
  where is_default = true;

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  variant_id text not null references public.product_variants(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 20),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id, variant_id)
);

create table if not exists public.wishlist_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'confirmed' check (
    status in ('confirmed', 'harvesting', 'packed', 'out_for_delivery', 'delivered', 'cancelled')
  ),
  subtotal integer not null check (subtotal >= 0),
  item_savings integer not null default 0 check (item_savings >= 0),
  promo_discount integer not null default 0 check (promo_discount >= 0),
  promo_code text references public.promo_codes(code),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  total integer not null check (total >= 0),
  address_snapshot jsonb not null,
  delivery_slot_snapshot jsonb not null,
  payment_method text not null check (payment_method in ('upi', 'card', 'cod')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'refunded')),
  rider_name text,
  rider_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id),
  variant_id text references public.product_variants(id),
  slug text not null,
  name text not null,
  image text not null,
  weight_label text not null,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price > 0),
  mrp integer not null check (mrp >= unit_price)
);

create table if not exists public.order_timeline_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null check (status in ('confirmed', 'harvesting', 'packed', 'out_for_delivery', 'delivered')),
  title text not null,
  description text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  sort_order integer not null
);

create table if not exists public.subscription_plans (
  id text primary key,
  slug text not null unique,
  name text not null,
  subtitle text not null,
  weight_estimate text not null,
  serves text not null,
  weekly_price integer not null check (weekly_price > 0),
  biweekly_price integer not null check (biweekly_price > 0),
  mrp integer not null check (mrp >= weekly_price),
  image text not null,
  badge text,
  included_highlights text[] not null default '{}',
  sample_basket text[] not null default '{}',
  exclusion_options text[] not null default '{}',
  is_active boolean not null default true
);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.subscription_plans(id),
  plan_name text not null,
  frequency text not null check (frequency in ('weekly', 'biweekly')),
  delivery_day text not null check (delivery_day in ('Wednesday', 'Saturday', 'Sunday')),
  delivery_slot_label text not null,
  excluded_items text[] not null default '{}' check (cardinality(excluded_items) <= 2),
  address_id uuid references public.addresses(id) on delete set null,
  address_label text not null,
  pincode text not null references public.serviceable_locations(pincode),
  status text not null default 'active' check (status in ('active', 'paused', 'cancelled')),
  next_delivery_date date not null,
  price_per_delivery integer not null check (price_per_delivery > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_slug) where is_active = true;
create index if not exists idx_products_tags_gin on public.products using gin(tags);
create index if not exists idx_variants_product on public.product_variants(product_id);
create index if not exists idx_addresses_user on public.addresses(user_id);
create index if not exists idx_orders_user_created on public.orders(user_id, created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_timeline_order on public.order_timeline_events(order_id, sort_order);
create index if not exists idx_user_subs_user on public.user_subscriptions(user_id, created_at desc);

