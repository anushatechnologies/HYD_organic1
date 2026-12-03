import { create } from "zustand";

let openClerkModalFn = null;
let signOutClerkFn = null;

export function registerClerkHandlers({ openSignIn, signOut }) {
  openClerkModalFn = typeof openSignIn === "function" ? openSignIn : null;
  signOutClerkFn = typeof signOut === "function" ? signOut : null;
}

export const useAuthStore = create((set, get) => ({
  user: null,
  initialized: false,
  clerkFailed: false,
  isAuthModalOpen: false,

  setClerkState: ({ user, initialized, clerkFailed }) =>
    set({
      user: user ?? null,
      initialized: Boolean(initialized),
      clerkFailed: Boolean(clerkFailed),
      ...(user ? { isAuthModalOpen: false } : {}),
    }),

  openAuthModal: () => {
    const { clerkFailed } = get();
    if (!clerkFailed && openClerkModalFn) {
      openClerkModalFn();
      return;
    }
    set({ isAuthModalOpen: true });
  },

  closeAuthModal: () => set({ isAuthModalOpen: false }),

  initAuth: () => {
    return () => {};
  },

  signOut: async () => {
    if (signOutClerkFn) {
      await signOutClerkFn();
    }
    set({ user: null });
  },
}));
