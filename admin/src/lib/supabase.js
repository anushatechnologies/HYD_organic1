import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  "";

const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
export const SUPABASE_URL = supabaseUrl;
export const STORAGE_BUCKET = "product-images";
const STOREFRONT_ORIGIN = (
  import.meta.env.VITE_STOREFRONT_URL || "https://hydorganic.com"
).replace(/\/+$/, "");

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: "hydorganic-admin-auth",
      },
    })
  : null;

export function resolveMediaUrl(pathOrUrl) {
  if (!pathOrUrl) return "";
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  if (pathOrUrl.startsWith("/images/")) {
    return `${STOREFRONT_ORIGIN}${pathOrUrl}`;
  }
  if (pathOrUrl.startsWith("/")) {
    return pathOrUrl;
  }
  if (!supabase) return `${STOREFRONT_ORIGIN}/${pathOrUrl}`;
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(pathOrUrl);
  return data?.publicUrl || `${STOREFRONT_ORIGIN}/${pathOrUrl}`;
}
