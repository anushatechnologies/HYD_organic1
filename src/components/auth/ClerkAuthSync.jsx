import { useEffect, useRef } from "react";
import { ClerkFailed, useAuth, useClerk, useSession, useUser } from "@clerk/clerk-react";
import { setClerkTokenGetter } from "@/lib/supabase";
import { registerClerkHandlers, useAuthStore } from "@/store/useAuthStore";

function ClerkFailedListener() {
  const setClerkState = useAuthStore((s) => s.setClerkState);
  useEffect(() => {
    setClerkState({ user: null, initialized: true, clerkFailed: true });
  }, [setClerkState]);
  return null;
}

export function ClerkAuthSync() {
  const { isLoaded: authLoaded, getToken } = useAuth();
  const { isLoaded: userLoaded, user } = useUser();
  const { session } = useSession();
  const clerk = useClerk();
  const setClerkState = useAuthStore((s) => s.setClerkState);

  const sessionRef = useRef(session);
  const getTokenRef = useRef(getToken);

  useEffect(() => {
    sessionRef.current = session;
    getTokenRef.current = getToken;
  }, [session, getToken]);

  useEffect(() => {
    setClerkTokenGetter(async () => {
      if (sessionRef.current) {
        return sessionRef.current.getToken();
      }
      if (getTokenRef.current) {
        return getTokenRef.current();
      }
      return null;
    });

    registerClerkHandlers({
      openSignIn: () => clerk.openSignIn(),
      signOut: () => clerk.signOut(),
    });

    return () => {
      setClerkTokenGetter(null);
      registerClerkHandlers({ openSignIn: null, signOut: null });
    };
  }, [clerk]);

  useEffect(() => {
    if (!authLoaded || !userLoaded) return;

    const normalizedUser = user
      ? {
          id: user.id,
          email: user.primaryEmailAddress?.emailAddress || "",
          fullName: user.fullName || user.firstName || "Hyd Organic Member",
          phone: user.primaryPhoneNumber?.phoneNumber || "",
          imageUrl: user.imageUrl || "",
        }
      : null;

    setClerkState({
      user: normalizedUser,
      initialized: true,
      clerkFailed: false,
    });
  }, [authLoaded, userLoaded, user, setClerkState]);

  return (
    <ClerkFailed>
      <ClerkFailedListener />
    </ClerkFailed>
  );
}

