-- Hyd Organic Clerk Third-Party Auth Migration for Supabase (07_clerk_auth.sql)
-- Prerequisites:
-- 1. Enable Clerk as a Third-Party Auth provider in Supabase Dashboard -> Authentication -> Third-Party Auth
--    with your Clerk domain (e.g. clerk.hydorganic.com).
-- 2. Run this script in Supabase SQL Editor AFTER 01_schema.sql, 02_rls_and_rpcs.sql, 04_grants.sql, and 06_admin.sql.

-- 1. Extract subject ('sub') as text for both Clerk IDs ("user_...") and Supabase UUIDs
create or replace function public.requesting_user_id()
returns text
language sql
stable
as $$
  select nullif(
    coalesce(
      auth.jwt() ->> 'sub',
      (current_setting('request.jwt.claims', true)::jsonb ->> 'sub')
    ),
    ''
  );
$$;

grant execute on function public.requesting_user_id() to anon, authenticated;

-- 2. Safely compare profiles.id (UUID for Admin Supabase Auth) without casting Clerk user_... strings to UUID
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id::text = public.requesting_user_id()
      and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- 3. Drop policies referencing user_id before altering column types from uuid to text
drop policy if exists "Users manage own addresses" on public.addresses;
drop policy if exists "Users manage own cart" on public.cart_items;
drop policy if exists "Users manage own wishlist" on public.wishlist_items;
drop policy if exists "Users read own orders" on public.orders;
drop policy if exists "Admins manage all orders" on public.orders;
drop policy if exists "Users read own order_items" on public.order_items;
drop policy if exists "Admins read all order_items" on public.order_items;
drop policy if exists "Users read own order_timeline" on public.order_timeline_events;
drop policy if exists "Admins manage order_timeline_events" on public.order_timeline_events;
drop policy if exists "Users manage own subscriptions" on public.user_subscriptions;
drop policy if exists "Admins manage all user_subscriptions" on public.user_subscriptions;

-- 4. Drop auth.users FKs and convert user_id columns to text (preserving existing rows)
alter table public.addresses drop constraint if exists addresses_user_id_fkey;
alter table public.cart_items drop constraint if exists cart_items_user_id_fkey;
alter table public.wishlist_items drop constraint if exists wishlist_items_user_id_fkey;
alter table public.orders drop constraint if exists orders_user_id_fkey;
alter table public.user_subscriptions drop constraint if exists user_subscriptions_user_id_fkey;

alter table public.addresses
  alter column user_id type text using user_id::text,
  alter column user_id set default public.requesting_user_id();

alter table public.cart_items
  alter column user_id type text using user_id::text,
  alter column user_id set default public.requesting_user_id();

alter table public.wishlist_items
  alter column user_id type text using user_id::text,
  alter column user_id set default public.requesting_user_id();

alter table public.orders
  alter column user_id type text using user_id::text,
  alter column user_id set default public.requesting_user_id();

alter table public.user_subscriptions
  alter column user_id type text using user_id::text,
  alter column user_id set default public.requesting_user_id();

-- 5. Recreate RLS policies using public.requesting_user_id() + public.is_admin()
create policy "Users manage own addresses" on public.addresses
  for all
  using (user_id = public.requesting_user_id())
  with check (user_id = public.requesting_user_id());

create policy "Users manage own cart" on public.cart_items
  for all
  using (user_id = public.requesting_user_id())
  with check (user_id = public.requesting_user_id());

create policy "Users manage own wishlist" on public.wishlist_items
  for all
  using (user_id = public.requesting_user_id())
  with check (user_id = public.requesting_user_id());

create policy "Users read own orders" on public.orders
  for select
  using (user_id = public.requesting_user_id());

create policy "Admins manage all orders" on public.orders
  for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Users read own order_items" on public.order_items
  for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = public.requesting_user_id()
    )
  );

create policy "Admins read all order_items" on public.order_items
  for select
  using (public.is_admin());

create policy "Users read own order_timeline" on public.order_timeline_events
  for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_timeline_events.order_id and o.user_id = public.requesting_user_id()
    )
  );

create policy "Admins manage order_timeline_events" on public.order_timeline_events
  for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Users manage own subscriptions" on public.user_subscriptions
  for all
  using (user_id = public.requesting_user_id())
  with check (user_id = public.requesting_user_id());

create policy "Admins manage all user_subscriptions" on public.user_subscriptions
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Update place_order and cancel_my_order RPCs to use text Clerk user IDs
create or replace function public.place_order(
  p_address_id uuid,
  p_slot_id text,
  p_payment_method text,
  p_promo_code text default null,
  p_items jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id text := public.requesting_user_id();
  v_address public.addresses%rowtype;
  v_location public.serviceable_locations%rowtype;
  v_slot public.delivery_slots%rowtype;
  v_promo public.promo_codes%rowtype;
  v_subtotal integer := 0;
  v_mrp_total integer := 0;
  v_item_savings integer := 0;
  v_promo_discount integer := 0;
  v_delivery_fee integer := 0;
  v_total integer := 0;
  v_order_id uuid;
  v_order_number text;
  v_item jsonb;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_qty integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Basket cannot be empty';
  end if;

  select * into v_address from public.addresses
  where id = p_address_id and user_id = v_user_id;
  if not found then
    raise exception 'Invalid delivery address';
  end if;

  select * into v_location from public.serviceable_locations
  where pincode = v_address.pincode and serviceable = true;
  if not found then
    raise exception 'Pincode % is not currently serviceable', v_address.pincode;
  end if;

  select * into v_slot from public.delivery_slots
  where id = p_slot_id and available = true;
  if not found then
    raise exception 'Selected delivery slot is unavailable';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 20 then
      raise exception 'Invalid item quantity';
    end if;

    select * into v_variant from public.product_variants
    where id = (v_item ->> 'variant_id')
      and product_id = (v_item ->> 'product_id')
      and in_stock = true;
    if not found then
      raise exception 'Variant unavailable or out of stock';
    end if;

    v_subtotal := v_subtotal + (v_variant.price * v_qty);
    v_mrp_total := v_mrp_total + (v_variant.mrp * v_qty);
  end loop;

  v_item_savings := greatest(0, v_mrp_total - v_subtotal);

  if p_promo_code is not null and btrim(p_promo_code) <> '' then
    select * into v_promo from public.promo_codes
    where code = upper(btrim(p_promo_code))
      and is_active = true
      and (expires_at is null or expires_at > now());
    if not found then
      raise exception 'Invalid or expired promo code';
    end if;
    if v_subtotal < v_promo.min_order then
      raise exception 'Minimum order ₹% required for %', v_promo.min_order, v_promo.code;
    end if;

    if v_promo.discount_type = 'percent' then
      v_promo_discount := round((v_subtotal * v_promo.value)::numeric / 100.0);
      if v_promo.max_discount is not null then
        v_promo_discount := least(v_promo_discount, v_promo.max_discount);
      end if;
    else
      v_promo_discount := v_promo.value;
    end if;
  end if;

  v_delivery_fee := case
    when v_subtotal >= v_location.min_order_free_delivery then 0
    else v_location.standard_delivery_fee + v_slot.fee
  end;

  v_total := greatest(0, v_subtotal - v_promo_discount + v_delivery_fee);
  v_order_number := 'HYD-' || to_char(now(), 'YYMM') || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');

  insert into public.orders (
    order_number, user_id, status, subtotal, item_savings, promo_discount,
    promo_code, delivery_fee, total, address_snapshot, delivery_slot_snapshot,
    payment_method, rider_name
  )
  values (
    v_order_number,
    v_user_id,
    'confirmed',
    v_subtotal,
    v_item_savings,
    v_promo_discount,
    case when v_promo_discount > 0 then v_promo.code else null end,
    v_delivery_fee,
    v_total,
    to_jsonb(v_address),
    to_jsonb(v_slot),
    p_payment_method,
    'Assigned before dispatch'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    select * into v_variant from public.product_variants where id = (v_item ->> 'variant_id');
    select * into v_product from public.products where id = v_variant.product_id;

    insert into public.order_items (
      order_id, product_id, variant_id, slug, name, image,
      weight_label, quantity, unit_price, mrp
    )
    values (
      v_order_id,
      v_product.id,
      v_variant.id,
      v_product.slug,
      v_product.name,
      coalesce(v_product.images ->> 0, ''),
      v_variant.weight_label,
      v_qty,
      v_variant.price,
      v_variant.mrp
    );
  end loop;

  insert into public.order_timeline_events (order_id, status, title, description, completed, completed_at, sort_order)
  values
    (v_order_id, 'confirmed', 'Order Confirmed', format('Scheduled for %s (%s) in %s.', v_slot.day_label, v_slot.time_range, v_address.area), true, now(), 1),
    (v_order_id, 'harvesting', 'Farm Harvest Allocation', 'Partner farms notified for fresh batch picking.', false, null, 2),
    (v_order_id, 'packed', 'Quality Checked & Kraft Packed', 'Hand-sorted at our Shamshabad packhouse.', false, null, 3),
    (v_order_id, 'out_for_delivery', 'Out for Delivery', format('Chilled van dispatch to %s.', v_address.pincode), false, null, 4),
    (v_order_id, 'delivered', 'Delivered to Doorstep', format('Handover at %s.', v_address.flat_door), false, null, 5);

  delete from public.cart_items where user_id = v_user_id;

  return v_order_id;
end;
$$;

create or replace function public.cancel_my_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.orders
  set status = 'cancelled'
  where id = p_order_id
    and user_id = public.requesting_user_id()
    and status not in ('delivered', 'cancelled');

  if not found then
    raise exception 'Order cannot be cancelled or was not found';
  end if;
end;
$$;

grant execute on function public.place_order(uuid, text, text, text, jsonb) to authenticated;
grant execute on function public.cancel_my_order(uuid) to authenticated;

