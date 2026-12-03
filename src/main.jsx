import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ClerkProvider } from "@clerk/react";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "./index.css";
import App from "./App.jsx";
import { ClerkAuthSync } from "./components/auth/ClerkAuthSync.jsx";
import { useAuthStore } from "./store/useAuthStore.js";

const prodOrDefaultKey =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  "";

const devKey =
  import.meta.env.VITE_CLERK_DEV_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_CLERK_DEV_PUBLISHABLE_KEY ||
  "";

const isLocalhost =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);

const isLiveKeyBlockedOnLocalhost =
  isLocalhost && prodOrDefaultKey.startsWith("pk_live_") && !devKey;

const activeClerkKey = isLocalhost
  ? devKey || (prodOrDefaultKey.startsWith("pk_test_") ? prodOrDefaultKey : "")
  : prodOrDefaultKey;

if (isLiveKeyBlockedOnLocalhost) {
  useAuthStore.getState().setClerkState({
    user: null,
    initialized: true,
    clerkFailed: true,
  });
}

class ClerkBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {activeClerkKey ? (
      <ClerkBoundary fallback={<App />}>
        <ClerkProvider
          publishableKey={activeClerkKey}
          afterSignOutUrl="/"
          appearance={{
            variables: {
              colorPrimary: "#244D34",
              colorBackground: "#FAF9F2",
              colorForeground: "#1B2A20",
              borderRadius: "0.75rem",
            },
          }}
        >
          <ClerkAuthSync />
          <App />
        </ClerkProvider>
      </ClerkBoundary>
    ) : (
      <App />
    )}
  </StrictMode>
);
