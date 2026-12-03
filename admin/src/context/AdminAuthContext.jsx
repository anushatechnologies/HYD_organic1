import { createContext, useContext, useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleError, setRoleError] = useState("");
  const [demoMode, setDemoMode] = useState(() => !isSupabaseConfigured);

  async function verifyAdminProfile(activeSession) {
    if (!activeSession?.user || !supabase) {
      setProfile(null);
      setRoleError("");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, phone, role")
        .eq("id", activeSession.user.id)
        .maybeSingle();

      if (error) {
        setProfile(null);
        setRoleError(
          error.message.includes("role")
            ? "Run supabase/06_admin.sql in Supabase SQL Editor to add the admin role column and policies."
            : error.message
        );
        return;
      }

      setProfile(data ?? null);
      setRoleError("");
    } catch (err) {
      setProfile(null);
      setRoleError(err.message || "Unable to verify admin profile.");
    }
  }

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      const initialSession = data?.session ?? null;
      setSession(initialSession);
      if (initialSession) {
        await verifyAdminProfile(initialSession);
      }
      if (mounted) setLoading(false);
    }

    init();

    if (!supabase) return () => {};

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession) {
        setDemoMode(false);
        await verifyAdminProfile(nextSession);
      } else {
        setProfile(null);
        setRoleError("");
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  async function signIn(email, password) {
    if (!supabase) {
      throw new Error("Supabase URL / publishable key missing.");
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    setDemoMode(false);
    await verifyAdminProfile(data.session);
    return data.session;
  }

  async function signOut() {
    setDemoMode(false);
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
  }

  async function refreshRole() {
    if (session) {
      await verifyAdminProfile(session);
    }
  }

  const isAdmin = Boolean(session && profile?.role === "admin");
  const canAccess = demoMode || isAdmin;

  return (
    <AdminAuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        roleError,
        isAdmin,
        demoMode,
        canAccess,
        isSupabaseConfigured,
        enterDemoMode: () => setDemoMode(true),
        exitDemoMode: () => setDemoMode(false),
        signIn,
        signOut,
        refreshRole,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return ctx;
}

