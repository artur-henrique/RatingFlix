import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/features/auth/session-cookie";
import { API_URL } from "./api-client";
import { visitorHeaders } from "./visitor-headers";

const FORWARDED_RESPONSE_HEADERS = ["content-type", "retry-after", "x-request-id"];

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ message, code }, { status });
}

/**
 * O navegador envia o cookie de sessão sozinho, até quando o pedido parte de
 * outro site. SameSite já barra isso; conferir a origem é a segunda barreira.
 */
export function rejectOtherSites(request: NextRequest): Response | null {
  const origin = request.headers.get("origin");
  const isSameSite = origin !== null && URL.parse(origin)?.host === request.headers.get("host");

  return isSameSite ? null : errorResponse(403, "CROSS_SITE_REQUEST", "Request from another site.");
}

/**
 * Repassa um pedido do navegador ao backend, trocando o cookie de sessão pelo
 * cabeçalho Authorization. Só vai adiante o que está escrito aqui: nem o cookie
 * nem um x-visitor-ip inventado pelo navegador chegam ao backend.
 */
export async function forwardToApi(request: NextRequest): Promise<Response> {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const contentType = request.headers.get("content-type");
  const body = await request.text();

  try {
    return await fetch(`${API_URL}${pathname.replace(/^\/api/, "")}${search}`, {
      method: request.method,
      headers: {
        ...(contentType ? { "Content-Type": contentType } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(await visitorHeaders()),
      },
      // Sem corpo, o Fastify recusaria um texto vazio como JSON inválido.
      body: body || undefined,
      cache: "no-store",
    });
  } catch (error) {
    console.error("Failed to reach the API", error);
    return errorResponse(502, "API_UNAVAILABLE", "The API is unavailable.");
  }
}

export function toBrowserResponse(response: Response): Response {
  // A resposta muda conforme quem pede: nenhum cache no caminho pode guardá-la.
  const headers = new Headers({ "cache-control": "no-store" });
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }

  return new Response(response.body, { status: response.status, headers });
}
