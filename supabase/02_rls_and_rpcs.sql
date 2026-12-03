-- Hyd Organic RLS Policies, Triggers, and RPC Functions (02_rls_and_rpcs.sql)

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_addresses_updated on public.addresses;
create trigger trg_addresses_updated before update on public.addresses
  for each row execute function public.set_updated_at();

drop trigger if exists trg_cart_items_updated on public.cart_items;
create trigger trg_cart_items_updated before update on public.cart_items
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists trg_user_subs_updated on public.user_subscriptions;
create trigger trg_user_subs_updated before update on public.user_subscriptions
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.phone
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.serviceable_locations enable row level security;
alter table public.delivery_slots enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.promo_codes enable row level security;
alter table public.addresses enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_timeline_events enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.user_subscriptions enable row level security;

drop policy if exists "Public read serviceable_locations" on public.serviceable_locations;
create policy "Public read serviceable_locations" on public.serviceable_locations for select using (true);

drop policy if exists "Public read delivery_slots" on public.delivery_slots;
create policy "Public read delivery_slots" on public.delivery_slots for select using (available = true);

drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories for select using (true);

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products for select using (is_active = true);

drop policy if exists "Public read variants" on public.product_variants;
create policy "Public read variants" on public.product_variants for select using (true);

drop policy if exists "Public read active promo_codes" on public.promo_codes;
create policy "Public read active promo_codes" on public.promo_codes for select using (is_active = true);

drop policy if exists "Public read active subscription_plans" on public.subscription_plans;
create policy "Public read active subscription_plans" on public.subscription_plans for select using (is_active = true);

drop policy if exists "Users manage own profile" on public.profiles;
create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Users manage own addresses" on public.addresses;
create policy "Users manage own addresses" on public.addresses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own cart" on public.cart_items;
create policy "Users manage own cart" on public.cart_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own wishlist" on public.wishlist_items;
create policy "Users manage own wishlist" on public.wishlist_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users read own orders" on public.orders;
create policy "Users read own orders" on public.orders
  for select using (auth.uid() = user_id);

drop policy if exists "Users read own order_items" on public.order_items;
create policy "Users read own order_items" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "Users read own order_timeline" on public.order_timeline_events;
create policy "Users read own order_timeline" on public.order_timeline_events
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_timeline_events.order_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "Users manage own subscriptions" on public.user_subscriptions;
create policy "Users manage own subscriptions" on public.user_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.place_order(
  p_address_id uuid,
  p_slot_id text,
  p_payment_method text,
  p_promo_code text default null,
  p_items jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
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
security definer set search_path = public
as $$
begin
  update public.orders
  set status = 'cancelled'
  where id = p_order_id
    and user_id = auth.uid()
    and status not in ('delivered', 'cancelled');

  if not found then
    raise exception 'Order cannot be cancelled or was not found';
  end if;
end;
$$;

