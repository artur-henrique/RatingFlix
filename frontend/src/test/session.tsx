import { render } from "@testing-library/react";
import { QueryProvider } from "@/components/shared/query-provider";
import { AuthProvider } from "@/features/auth/auth-context";
import { setStoredToken } from "@/features/auth/token-storage";

export { TOKEN_KEY } from "@/features/auth/token-storage";

const ONE_HOUR = 3600;

export function makeToken({ id = "me", username = "artur", expiresIn = ONE_HOUR } = {}): string {
  const payload = { sub: id, username, exp: Math.floor(Date.now() / 1000) + expiresIn };
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}

export function signIn(options?: Parameters<typeof makeToken>[0]): string {
  const token = makeToken(options);
  setStoredToken(token);
  return token;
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
