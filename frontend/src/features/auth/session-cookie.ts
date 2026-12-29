export const SESSION_COOKIE = "ratingflix_session";

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    // Em desenvolvimento o site roda em http://, onde um cookie Secure se perde
    // em alguns navegadores.
    secure: process.env.NODE_ENV === "production",
    path: "/",
  } as const;
}
