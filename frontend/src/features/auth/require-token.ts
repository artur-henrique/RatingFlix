import { ApiError } from "@/lib/api-client";

// Falha como um 401 do backend, para a interface reagir do mesmo jeito.
export function requireToken(token: string | null): string {
  if (!token) {
    throw new ApiError(401, "Missing token.", { code: "UNAUTHORIZED" });
  }

  return token;
}
