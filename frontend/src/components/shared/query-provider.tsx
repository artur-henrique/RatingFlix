"use client";

import { useEffect, useState } from "react";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { clearStoredSession, getStoredSession, subscribeSession } from "@/features/auth/session-storage";
import { ApiError } from "@/lib/api-client";

const MAX_RETRIES = 2;

function isClientError(error: unknown): boolean {
  return error instanceof ApiError && error.status >= 400 && error.status < 500;
}

// O backend recusou o token (expirou ou foi invalidado): sem isto, a tela
// continuaria mostrando o usuário como logado e toda ação falharia.
function endSessionIfRejected(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    clearStoredSession();
  }
}

function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: endSessionIfRejected }),
    mutationCache: new MutationCache({ onError: endSessionIfRejected }),
    defaultOptions: {
      queries: {
        // Repetir não muda a resposta de um erro 4xx.
        retry: (failureCount, error) => !isClientError(error) && failureCount < MAX_RETRIES,
      },
    },
  });
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  useEffect(
    () =>
      subscribeSession(() => {
        // Quem entrar depois nesta aba não pode ver os dados de quem saiu.
        if (!getStoredSession()) queryClient.clear();
      }),
    [queryClient]
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
