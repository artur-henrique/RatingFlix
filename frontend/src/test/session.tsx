import { render } from "@testing-library/react";
import { QueryProvider } from "@/components/shared/query-provider";
import { AuthProvider } from "@/features/auth/auth-context";
import { setStoredSession } from "@/features/auth/session-storage";

const ONE_HOUR_MS = 3_600_000;

export function signIn({ id = "me", username = "artur", expiresIn = ONE_HOUR_MS } = {}) {
  setStoredSession({ id, username, expiresAt: Date.now() + expiresIn });
}

export function renderApp(ui: React.ReactElement) {
  return render(ui, {
    wrapper: ({ children }) => (
      <QueryProvider>
        <AuthProvider>{children}</AuthProvider>
      </QueryProvider>
    ),
  });
}
