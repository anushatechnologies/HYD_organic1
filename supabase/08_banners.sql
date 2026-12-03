-- Storefront Banners Table & Clerk-Compatible RLS Policies (08_banners.sql)
-- Run in Supabase SQL Editor AFTER 01_schema.sql, 04_grants.sql, 06_admin.sql, and 07_clerk_auth.sql

create table if not exists public.banners (
  id text primary key,
  title text not null,
  subtitle text,
  badge_text text,
  placement text not null default 'home_hero',
  image text not null default '',
  mobile_image text,
  cta_label text,
  cta_link text,
  accent_color text not null default '#193825',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.banners enable row level security;

drop policy if exists "Public can view active banners" on public.banners;
create policy "Public can view active banners"
on public.banners for select
to anon, authenticated
using (
  is_active = true
  and (starts_at is null or starts_at <= now())
  and (ends_at is null or ends_at >= now())
);

drop policy if exists "Admins can manage banners" on public.banners;
create policy "Admins can manage banners"
on public.banners for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

grant select on public.banners to anon, authenticated;
grant select, insert, update, delete on public.banners to authenticated;

