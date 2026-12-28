import { FastifyRequest } from "fastify";
import { TokenService } from "../../../domain/services/token-service.js";
import { getAuthenticatedUser } from "../authenticated-user.js";

// Identifica quem fez a requisição, sem exigir login: token ausente ou
// inválido segue como anônimo. Usado sozinho em rotas públicas que mostram
// algo a mais para quem está logado (ex.: "já votei nesta review?").
export function makeAuthenticateOptional(tokenService: TokenService) {
  return async (request: FastifyRequest): Promise<void> => {
    const [scheme, token] = request.headers.authorization?.split(" ") ?? [];
    request.user = scheme === "Bearer" && token ? tokenService.verify(token) : null;
  };
}

export function makeAuthenticate(tokenService: TokenService) {
  const identify = makeAuthenticateOptional(tokenService);

  return async (request: FastifyRequest): Promise<void> => {
    await identify(request);
    getAuthenticatedUser(request);
  };
}
