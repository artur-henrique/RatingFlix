import { ApiError } from "./api-client";

// Códigos definidos em backend/src/infra/http/error-handler.ts.
const MESSAGES_BY_CODE: Record<string, string> = {
  INVALID_CREDENTIALS: "E-mail ou senha incorretos.",
  USER_ALREADY_EXISTS: "Este e-mail ou nome de usuário já está em uso.",
  REVIEW_ALREADY_EXISTS: "Você já avaliou este título.",
  REVIEW_NOT_FOUND: "Esta crítica não existe mais.",
  SELF_VOTING: "Você não pode votar na sua própria crítica.",
  UNAUTHORIZED: "Sua sessão expirou. Entre novamente.",
  API_UNAVAILABLE: "O RatingFlix está fora do ar. Tente de novo em instantes.",
  EXTERNAL_SERVICE_ERROR: "O catálogo de filmes está fora do ar. Tente de novo em instantes.",
};

export function getErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status === 429) return "Muitas tentativas. Aguarde um minuto e tente de novo.";

  return MESSAGES_BY_CODE[error.code ?? ""] ?? fallback;
}
