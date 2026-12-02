import { create } from "zustand";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export const useAuthStore = create((set) => ({
  user: null,
  session: null,
  initialized: false,
  isAuthModalOpen: false,

  openAuthModal: () => set({ isAuthModalOpen: true }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),

  initAuth: () => {
    if (!isSupabaseConfigured || !supabase) {
      set({ initialized: true });
      return () => {};
    }

    supabase.auth.getSession().then(({ data }) => {
      set({
        session: data.session ?? null,
        user: data.session?.user ?? null,
        initialized: true,
      });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      set({
        session: session ?? null,
        user: session?.user ?? null,
        initialized: true,
      });
    });

    return () => subscription.unsubscribe();
  },

  signInWithPassword: async (email, password) => {
    if (!supabase) throw new Error("Supabase is not configured.");
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    set({ session: data.session, user: data.user, isAuthModalOpen: false });
    return data;
  },

  signUpWithPassword: async ({ email, password, fullName, phone }) => {
    if (!supabase) throw new Error("Supabase is not configured.");
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
        },
      },
    });
    if (error) throw error;
    if (data.session) {
      set({ session: data.session, user: data.user, isAuthModalOpen: false });
    }
    return data;
  },

  signOut: async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    set({ session: null, user: null });
  },
}));

