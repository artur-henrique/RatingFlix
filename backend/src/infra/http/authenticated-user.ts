import { FastifyRequest } from "fastify";
import { TokenPayload } from "../../domain/services/token-service.js";
import { UnauthorizedError } from "../../domain/errors/unauthorized-error.js";

declare module "fastify" {
  interface FastifyRequest {
    user: TokenPayload | null; // null = requisição anônima
  }
}

export function getAuthenticatedUser(request: FastifyRequest): TokenPayload {
  if (!request.user) {
    throw new UnauthorizedError();
  }

  return request.user;
}
