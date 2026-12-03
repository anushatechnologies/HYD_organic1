import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ClerkProvider } from "@clerk/clerk-react";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "./index.css";
import App from "./App.jsx";
import { ClerkAuthSync } from "./components/auth/ClerkAuthSync.jsx";

const clerkPublishableKey =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  "";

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
    {clerkPublishableKey ? (
      <ClerkBoundary fallback={<App />}>
        <ClerkProvider
          publishableKey={clerkPublishableKey}
          afterSignOutUrl="/"
          appearance={{
            variables: {
              colorPrimary: "#244D34",
              colorBackground: "#FAF9F2",
              colorText: "#1B2A20",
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
