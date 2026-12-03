-- Hyd Organic Admin Roles, RLS Policies, and Fulfillment RPCs (06_admin.sql)
-- Run in Supabase SQL Editor AFTER 01_schema.sql, 02_rls_and_rpcs.sql, 04_grants.sql, and 05_storage.sql

-- 1. Role column on public.profiles
alter table public.profiles
  add column if not exists role text not null default 'customer'
  check (role in ('customer', 'admin'));

-- 2. Admin helper function (security definer so RLS checks never recurse)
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
    where id = auth.uid()
      and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- 3. Prevent non-admins from escalating their own role via client API
create or replace function public.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only administrators can modify profile roles';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_role on public.profiles;
create trigger trg_guard_profile_role
  before update on public.profiles
  for each row execute function public.guard_profile_role_change();

-- 4. Admin read/write policies on storefront & operations tables
drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles" on public.profiles
  for select using (public.is_admin());

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage product_variants" on public.product_variants;
create policy "Admins manage product_variants" on public.product_variants
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage serviceable_locations" on public.serviceable_locations;
create policy "Admins manage serviceable_locations" on public.serviceable_locations
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage delivery_slots" on public.delivery_slots;
create policy "Admins manage delivery_slots" on public.delivery_slots
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage promo_codes" on public.promo_codes;
create policy "Admins manage promo_codes" on public.promo_codes
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage subscription_plans" on public.subscription_plans;
create policy "Admins manage subscription_plans" on public.subscription_plans
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage all orders" on public.orders;
create policy "Admins manage all orders" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins read all order_items" on public.order_items;
create policy "Admins read all order_items" on public.order_items
  for select using (public.is_admin());

drop policy if exists "Admins manage order_timeline_events" on public.order_timeline_events;
create policy "Admins manage order_timeline_events" on public.order_timeline_events
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage all user_subscriptions" on public.user_subscriptions;
create policy "Admins manage all user_subscriptions" on public.user_subscriptions
  for all using (public.is_admin()) with check (public.is_admin());

-- 5. Grants for authenticated role (strictly gated by the admin RLS policies above)
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.product_variants to authenticated;
grant select, insert, update, delete on public.serviceable_locations to authenticated;
grant select, insert, update, delete on public.delivery_slots to authenticated;
grant select, insert, update, delete on public.promo_codes to authenticated;
grant select, insert, update, delete on public.subscription_plans to authenticated;
grant select, update on public.orders to authenticated;
grant select, insert, update, delete on public.order_timeline_events to authenticated;

-- 6. Tighten storage writes to admins only
drop policy if exists "Authenticated upload product-images" on storage.objects;
create policy "Admin upload product-images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Authenticated update product-images" on storage.objects;
create policy "Admin update product-images"
on storage.objects for update
to authenticated
using (bucket_id = 'product-images' and public.is_admin())
with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Authenticated delete product-images" on storage.objects;
create policy "Admin delete product-images"
on storage.objects for delete
to authenticated
using (bucket_id = 'product-images' and public.is_admin());

-- 7. Order status + rider + payment fulfillment RPC
create or replace function public.admin_advance_order_status(
  p_order_id uuid,
  p_status text,
  p_rider_name text default null,
  p_rider_phone text default null,
  p_payment_status text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rank integer;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  if p_status not in ('confirmed', 'harvesting', 'packed', 'out_for_delivery', 'delivered', 'cancelled') then
    raise exception 'Invalid order status: %', p_status;
  end if;

  update public.orders
  set
    status = p_status,
    rider_name = coalesce(nullif(btrim(p_rider_name), ''), rider_name),
    rider_phone = coalesce(nullif(btrim(p_rider_phone), ''), rider_phone),
    payment_status = coalesce(nullif(btrim(p_payment_status), ''), payment_status)
  where id = p_order_id;

  if not found then
    raise exception 'Order not found';
  end if;

  if p_status <> 'cancelled' then
    v_rank := case p_status
      when 'confirmed' then 1
      when 'harvesting' then 2
      when 'packed' then 3
      when 'out_for_delivery' then 4
      when 'delivered' then 5
    end;

    update public.order_timeline_events
    set
      completed = (sort_order <= v_rank),
      completed_at = case
        when sort_order <= v_rank then coalesce(completed_at, now())
        else null
      end
    where order_id = p_order_id;
  end if;
end;
$$;

grant execute on function public.admin_advance_order_status(uuid, text, text, text, text) to authenticated;

-- 8. Promote your admin account (replace email with your Supabase Auth user email):
-- insert into public.profiles (id, full_name, role)
-- select id, coalesce(raw_user_meta_data ->> 'full_name', 'Admin'), 'admin'
-- from auth.users
-- where email = 'admin@hydorganic.com'
-- on conflict (id) do update set role = 'admin';

