"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { login as loginRequest, logout as logoutRequest, registerUser as registerRequest } from "./api";
import {
  clearStoredSession,
  getServerSession,
  getStoredSession,
  setStoredSession,
  subscribeSession,
  type StoredSession,
} from "./session-storage";
import type { AuthUser, LoginPayload, RegisterPayload } from "./types";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function userFromSession(stored: string | null): AuthUser | null {
  if (!stored) return null;
  const { id, username, expiresAt } = JSON.parse(stored) as StoredSession;
  return expiresAt > Date.now() ? { id, username } : null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // useSyncExternalStore, não useEffect+setState: quem entrou fica
  // no localStorage (fonte única de verdade), e este hook é o jeito que o
  // próprio React recomenda para ler uma fonte de dados externa ao React
  // sem quebrar a hidratação. getServerSession() devolve undefined no
  // servidor/antes de hidratar; getStoredSession() devolve o valor real
  // (string ou null) assim que roda no navegador.
  const session = useSyncExternalStore(subscribeSession, getStoredSession, getServerSession);

  const user = useMemo(() => userFromSession(session ?? null), [session]);

  const status: AuthStatus = session === undefined ? "loading" : user ? "authenticated" : "unauthenticated";

  const login = useCallback(async (payload: LoginPayload) => {
    const { user, expiresAt } = await loginRequest(payload);
    setStoredSession({ id: user.id, username: user.username, expiresAt });
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload) => {
      await registerRequest(payload);
      // POST /users não inicia a sessão — logamos em seguida com as mesmas
      // credenciais para já entrar na conta recém-criada.
      await login({ email: payload.email, password: payload.password });
    },
    [login]
  );

  // Só o servidor apaga o cookie: se o pedido falhar, a pessoa continua logada,
  // e a tela não pode dizer o contrário.
  const logout = useCallback(async () => {
    await logoutRequest();
    clearStoredSession();
  }, []);

  const value = useMemo(
    () => ({ user, status, login, register, logout }),
    [user, status, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
