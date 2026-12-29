import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/features/auth/session-cookie";
import type { AuthUser, LoginResponse } from "@/features/auth/types";
import { forwardToApi, rejectOtherSites, toBrowserResponse } from "@/lib/api-proxy";

export const maxDuration = 60;

// Sem conferir a assinatura: o token acabou de vir do backend.
function getExpiration(token: string): number {
  const [, payload] = token.split(".");
  return JSON.parse(Buffer.from(payload, "base64url").toString()).exp * 1000;
}

// Login: o token vai para um cookie que o JavaScript da página não lê, e não
// aparece na resposta.
export async function POST(request: NextRequest) {
  const rejected = rejectOtherSites(request);
  if (rejected) return rejected;

  const response = await forwardToApi(request);
  if (!response.ok) return toBrowserResponse(response);

  const { user, token } = (await response.json()) as { user: AuthUser; token: string };
  const expiresAt = getExpiration(token);

  const result = NextResponse.json<LoginResponse>({ user, expiresAt }, { headers: { "cache-control": "no-store" } });
  result.cookies.set(SESSION_COOKIE, token, { ...sessionCookieOptions(), expires: expiresAt });
  return result;
}

export async function DELETE(request: NextRequest) {
  const rejected = rejectOtherSites(request);
  if (rejected) return rejected;

  const result = new NextResponse(null, { status: 204 });
  result.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  return result;
}
