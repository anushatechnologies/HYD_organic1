import { useState } from "react";
import { AlertTriangle, CheckCircle2, Leaf, Lock, RefreshCw } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";

export function AdminLoginGate() {
  const {
    user,
    profile,
    roleError,
    isSupabaseConfigured,
    signIn,
    signOut,
    refreshRole,
    enterDemoMode,
  } = useAdminAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err.message || "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9F2] px-4 py-10 text-[#1B2A20]">
      <div className="w-full max-w-md rounded-2xl border border-[#E4E1D2] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#244D34] text-[#FAF9F2]">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[#193825]">
              Hyd Organic Admin
            </h1>
            <p className="text-xs text-[#5B6960]">
              Hyderabad farm dispatch, catalog &amp; pricing console
            </p>
          </div>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">Admin role required</p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-900">
                    Signed in as <span className="font-semibold">{user.email}</span> (role:{" "}
                    <code className="rounded bg-amber-100 px-1 py-0.5">
                      {profile?.role || "none"}
                    </code>
                    ).
                  </p>
                  {roleError && (
                    <p className="mt-2 text-xs font-medium text-red-700">{roleError}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#E4E1D2] bg-[#FAF9F2] p-3.5 text-xs">
              <p className="mb-1.5 font-semibold text-[#193825]">
                Run <code>supabase/06_admin.sql</code> then promote this account in Supabase SQL Editor:
              </p>
              <pre className="overflow-x-auto rounded-lg bg-[#193825] p-3 text-[11px] leading-relaxed text-[#E2EBD4]">
{`insert into public.profiles (id, full_name, role)
values ('${user.id}', 'Admin', 'admin')
on conflict (id) do update set role = 'admin';`}
              </pre>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={refreshRole}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#244D34] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193825]"
              >
                <RefreshCw className="h-4 w-4" />
                Recheck Admin Access
              </button>
              <button
                type="button"
                onClick={signOut}
                className="rounded-xl border border-[#DDD9C8] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B2A20] hover:bg-[#F2F0E4]"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isSupabaseConfigured && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Supabase env keys were not found. Add <code>VITE_SUPABASE_URL</code> and{" "}
                <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> or use Local Demo Mode below.
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5B6960]">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@hydorganic.com"
                className="w-full rounded-xl border border-[#DDD9C8] bg-[#FAF9F2] px-3.5 py-2.5 text-sm outline-none focus:border-[#244D34] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5B6960]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#DDD9C8] bg-[#FAF9F2] px-3.5 py-2.5 text-sm outline-none focus:border-[#244D34] focus:bg-white"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !isSupabaseConfigured}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#244D34] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193825] disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {busy ? "Verifying..." : "Sign In to Operations Console"}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-[#E4E1D2] pt-4">
          <button
            type="button"
            onClick={enterDemoMode}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C6D8AE] bg-[#E2EBD4]/60 px-4 py-2 text-xs font-semibold text-[#193825] transition hover:bg-[#E2EBD4]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Preview Local Demo Sandbox (No SQL Required)
          </button>
        </div>
      </div>
    </div>
  );
}

