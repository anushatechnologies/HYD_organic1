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

let clerkTokenGetter = null;

export function setClerkTokenGetter(getter) {
  clerkTokenGetter = typeof getter === "function" ? getter : null;
}

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      accessToken: async () => {
        if (!clerkTokenGetter) return null;
        try {
          return (await clerkTokenGetter()) ?? null;
        } catch {
          return null;
        }
      },
    })
  : null;

export const STORAGE_BUCKET = "product-images";

export function resolveMediaUrl(pathOrUrl) {
  if (!pathOrUrl) return "";
  if (
    pathOrUrl.startsWith("http://") ||
    pathOrUrl.startsWith("https://") ||
    pathOrUrl.startsWith("/")
  ) {
    return pathOrUrl;
  }
  if (!supabase) return `/${pathOrUrl}`;
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(pathOrUrl);
  return data?.publicUrl || `/${pathOrUrl}`;
}
