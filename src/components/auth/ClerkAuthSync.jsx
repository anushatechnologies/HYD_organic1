import { useEffect, useRef } from "react";
import { ClerkFailed, useAuth, useClerk, useSession, useUser } from "@clerk/react";
import { useSignIn, useSignUp } from "@clerk/react/legacy";
import { setClerkTokenGetter } from "@/lib/supabase";
import { registerClerkHandlers, useAuthStore } from "@/store/useAuthStore";

function getClerkErrorMessage(err, fallback) {
  return err?.errors?.[0]?.longMessage || err?.errors?.[0]?.message || err?.message || fallback;
}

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
  const { isLoaded: signInLoaded, signIn, setActive: setSignInActive } = useSignIn();
  const { isLoaded: signUpLoaded, signUp, setActive: setSignUpActive } = useSignUp();
  const setClerkState = useAuthStore((s) => s.setClerkState);

  const refs = useRef({
    session,
    getToken,
    signInLoaded,
    signIn,
    setSignInActive,
    signUpLoaded,
    signUp,
    setSignUpActive,
  });

  useEffect(() => {
    refs.current = {
      session,
      getToken,
      signInLoaded,
      signIn,
      setSignInActive,
      signUpLoaded,
      signUp,
      setSignUpActive,
    };
  });

  useEffect(() => {
    setClerkTokenGetter(async () => {
      if (refs.current.session) return refs.current.session.getToken();
      if (refs.current.getToken) return refs.current.getToken();
      return null;
    });

    registerClerkHandlers({
      signOut: () => clerk.signOut(),
      signInWithPassword: async (email, password) => {
        const { signInLoaded: loaded, signIn: si, setSignInActive: setActive } = refs.current;
        if (!loaded || !si) throw new Error("Sign-in is still loading.");
        try {
          const res = await si.create({ identifier: email.trim(), password });
          if (res.status === "complete") {
            await setActive({ session: res.createdSessionId });
            return { status: "complete" };
          }
          if (res.status === "needs_first_factor") {
            const attempt = await si.attemptFirstFactor({ strategy: "password", password });
            if (attempt.status === "complete") {
              await setActive({ session: attempt.createdSessionId });
              return { status: "complete" };
            }
          }
          if (res.status === "needs_second_factor") {
            const factor = res.supportedSecondFactors?.find((f) => f.strategy === "email_code");
            if (factor) {
              await si.prepareSecondFactor({
                strategy: "email_code",
                emailAddressId: factor.emailAddressId,
              });
              return { status: "needs_second_factor" };
            }
          }
          throw new Error(`Sign-in requires step: ${res.status}`);
        } catch (err) {
          throw new Error(getClerkErrorMessage(err, "Sign-in failed."));
        }
      },
      verifySignInCode: async (code) => {
        const { signInLoaded: loaded, signIn: si, setSignInActive: setActive } = refs.current;
        if (!loaded || !si) throw new Error("Sign-in is still loading.");
        try {
          const attempt = await si.attemptSecondFactor({
            strategy: "email_code",
            code: code.trim(),
          });
          if (attempt.status === "complete") {
            await setActive({ session: attempt.createdSessionId });
            return { status: "complete" };
          }
          throw new Error(`Verification status: ${attempt.status}`);
        } catch (err) {
          throw new Error(getClerkErrorMessage(err, "Invalid code."));
        }
      },
      signUpWithPassword: async (email, password, fullName, phone) => {
        const { signUpLoaded: loaded, signUp: su, setSignUpActive: setActive } = refs.current;
        if (!loaded || !su) throw new Error("Sign-up is still loading.");
        try {
          const parts = (fullName || "").trim().split(/\s+/).filter(Boolean);
          const cleanPhone = (phone || "").trim();
          const res = await su.create({
            emailAddress: email.trim(),
            password,
            ...(parts[0] ? { firstName: parts[0] } : {}),
            ...(parts.length > 1 ? { lastName: parts.slice(1).join(" ") } : {}),
            ...(cleanPhone ? { unsafeMetadata: { phone: cleanPhone } } : {}),
          });
          if (res.status === "complete") {
            await setActive({ session: res.createdSessionId });
            return { status: "complete" };
          }
          await su.prepareEmailAddressVerification({ strategy: "email_code" });
          return { status: "needs_verification" };
        } catch (err) {
          throw new Error(getClerkErrorMessage(err, "Sign-up failed."));
        }
      },
      verifySignUpCode: async (code) => {
        const { signUpLoaded: loaded, signUp: su, setSignUpActive: setActive } = refs.current;
        if (!loaded || !su) throw new Error("Sign-up is still loading.");
        try {
          const attempt = await su.attemptEmailAddressVerification({ code: code.trim() });
          if (attempt.status === "complete") {
            await setActive({ session: attempt.createdSessionId });
            return { status: "complete" };
          }
          throw new Error(`Verification status: ${attempt.status}`);
        } catch (err) {
          throw new Error(getClerkErrorMessage(err, "Invalid verification code."));
        }
      },
    });

    return () => {
      setClerkTokenGetter(null);
      registerClerkHandlers({
        signOut: null,
        signInWithPassword: null,
        verifySignInCode: null,
        signUpWithPassword: null,
        verifySignUpCode: null,
      });
    };
  }, [clerk]);

  useEffect(() => {
    if (!authLoaded || !userLoaded) return;
    const normalizedUser = user
      ? {
        id: user.id,
        email: user.primaryEmailAddress?.emailAddress || "",
        fullName: user.fullName || user.firstName || "Hyd Organic Member",
        phone: user.primaryPhoneNumber?.phoneNumber || user.unsafeMetadata?.phone || "",
        imageUrl: user.imageUrl || "",
      }
      : null;
    setClerkState({ user: normalizedUser, initialized: true, clerkFailed: false });
  }, [authLoaded, userLoaded, user, setClerkState]);

  return (
    <ClerkFailed>
      <ClerkFailedListener />
    </ClerkFailed>
  );
}