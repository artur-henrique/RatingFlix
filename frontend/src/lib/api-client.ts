// O navegador fala só com o próprio site, em /api, que repassa ao backend (ver
// api-proxy.ts): assim o cookie de sessão é do mesmo site e o navegador o aceita.
// No servidor, o backend é chamado direto. Dentro do Docker Compose ele atende
// pelo nome do serviço (`http://backend:3333`), daí API_URL_INTERNAL; fora do
// Docker, ela não existe e vale NEXT_PUBLIC_API_URL.
export const API_URL =
  typeof window === "undefined" ? (process.env.API_URL_INTERNAL ?? process.env.NEXT_PUBLIC_API_URL) : "/api";

export class ApiError extends Error {
  status: number;
  code?: string;
  issues?: unknown;

  constructor(status: number, message: string, details: { code?: string; issues?: unknown } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = details.code;
    this.issues = details.issues;
  }
}

interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

/**
 * Wrapper fino sobre fetch para chamar o backend do RatingFlix. No navegador, a
 * sessão vai sozinha, no cookie.
 */
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { headers, body, ...rest } = options;

  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      // Só manda Content-Type quando há corpo de fato — com um corpo vazio
      // (ex: DELETE), o Fastify tenta fazer parse de JSON vazio e quebra
      // com FST_ERR_CTP_EMPTY_JSON_BODY.
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(response.status, data?.message ?? "Erro inesperado.", {
      code: data?.code,
      issues: data?.issues,
    });
  }

  return data as T;
}
