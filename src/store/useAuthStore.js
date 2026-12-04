import { create } from "zustand";

let clerkHandlers = {
  signOut: null,
  signInWithPassword: null,
  verifySignInCode: null,
  signUpWithPassword: null,
  verifySignUpCode: null,
};

export function registerClerkHandlers(handlers) {
  clerkHandlers = { ...clerkHandlers, ...handlers };
}

export const useAuthStore = create((set) => ({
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

  openAuthModal: () => set({ isAuthModalOpen: true }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),
  initAuth: () => () => { },

  signInWithPassword: async (email, password) => {
    if (!clerkHandlers.signInWithPassword) {
      throw new Error("Clerk sign-in is unavailable in this environment.");
    }
    return clerkHandlers.signInWithPassword(email, password);
  },

  verifySignInCode: async (code) => {
    if (!clerkHandlers.verifySignInCode) {
      throw new Error("Clerk verification is unavailable.");
    }
    return clerkHandlers.verifySignInCode(code);
  },

  signUpWithPassword: async (email, password, fullName, phone) => {
    if (!clerkHandlers.signUpWithPassword) {
      throw new Error("Clerk sign-up is unavailable in this environment.");
    }
    return clerkHandlers.signUpWithPassword(email, password, fullName, phone);
  },

  verifySignUpCode: async (code) => {
    if (!clerkHandlers.verifySignUpCode) {
      throw new Error("Clerk verification is unavailable.");
    }
    return clerkHandlers.verifySignUpCode(code);
  },

  signOut: async () => {
    if (clerkHandlers.signOut) {
      await clerkHandlers.signOut();
    }
    set({ user: null });
  },
}));