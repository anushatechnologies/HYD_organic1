# Hyd Organic Admin (`c:\hydorganic\admin`)

Standalone React + Vite operations console for managing Hyd Organic orders, harvest inventory, categories, weekly subscriptions, promo codes, Hyderabad pincodes, and Supabase Storage media (`product-images`).

## Local Development

```bash
cd admin
npm install
npm run dev
```

Runs on `http://127.0.0.1:5174/`. When `admin/.env.local` is absent, Vite automatically reads `../.env.local` from the repository root (`VITE_SUPABASE_*` or `NEXT_PUBLIC_SUPABASE_*`).

## Database Setup

Run `supabase/06_admin.sql` in your Supabase SQL Editor after `01_schema.sql` through `05_storage.sql`, then grant `role = 'admin'` to your operator account in `public.profiles`:

```sql
insert into public.profiles (id, full_name, role)
select id, coalesce(raw_user_meta_data ->> 'full_name', 'Admin'), 'admin'
from auth.users
where email = 'admin@hydorganic.com'
on conflict (id) do update set role = 'admin';
```

## Vercel Deployment (Separate Project)

Create a second Vercel project pointing to the same GitHub repository with:
- **Root Directory**: `admin`
- **Framework Preset**: Vite
- **Environment Variables**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_*`)

