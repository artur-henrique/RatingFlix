// Só o que a tela precisa para saber quem entrou. O token fica num cookie
// httpOnly, fora do alcance do JavaScript (ver app/api/sessions/route.ts).
export interface StoredSession {
  id: string;
  username: string;
  expiresAt: number;
}

export const SESSION_KEY = "ratingflix:session";
// Onde o token ficava antes do cookie: apagado para não sobrar no navegador.
const LEGACY_TOKEN_KEY = "ratingflix:token";

type Listener = () => void;
const listeners = new Set<Listener>();

function emitChange() {
  for (const listener of listeners) listener();
}

/**
 * Assinatura para useSyncExternalStore: notifica quando a sessão muda,
 * seja por login()/logout() nesta mesma aba (emitChange) ou por outra aba
 * (evento "storage" do navegador — assim um logout em uma aba desloga as
 * outras também).
 */
export function subscribeSession(listener: Listener): () => void {
  window.localStorage.removeItem(LEGACY_TOKEN_KEY);
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === SESSION_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// Devolve o texto, não o objeto: useSyncExternalStore compara por igualdade, e
// um objeto novo a cada leitura renderizaria sem parar.
export function getStoredSession(): string | null {
  return window.localStorage.getItem(SESSION_KEY);
}

// Sentinela usada como snapshot no servidor / antes da hidratação — undefined
// é distinto de null (null = "sem sessão", undefined = "ainda não sabemos").
export function getServerSession(): string | undefined {
  return undefined;
}

export function setStoredSession(session: StoredSession): void {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  emitChange();
}

export function clearStoredSession(): void {
  window.localStorage.removeItem(SESSION_KEY);
  emitChange();
}
