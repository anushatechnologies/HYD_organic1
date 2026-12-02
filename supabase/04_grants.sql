-- Run this in Supabase SQL Editor to grant REST API permissions to anon & authenticated roles
grant usage on schema public to anon, authenticated;

-- Public catalog & Hyderabad serviceability tables (read-only for anon & authenticated)
grant select on public.serviceable_locations to anon, authenticated;
grant select on public.delivery_slots to anon, authenticated;
grant select on public.categories to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.product_variants to anon, authenticated;
grant select on public.promo_codes to anon, authenticated;
grant select on public.subscription_plans to anon, authenticated;

-- Authenticated user tables (enforced by RLS policies)
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select, insert, update, delete on public.wishlist_items to authenticated;
grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select on public.order_timeline_events to authenticated;
grant select, insert, update, delete on public.user_subscriptions to authenticated;

-- RPC execution grants
grant execute on function public.place_order(uuid, text, text, text, jsonb) to authenticated;
grant execute on function public.cancel_my_order(uuid) to authenticated;

