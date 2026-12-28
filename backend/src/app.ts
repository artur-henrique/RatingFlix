import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { fastify, FastifyInstance, FastifyServerOptions } from "fastify";
import { Dependencies, makeUseCases } from "./container.js";
import { errorHandler } from "./infra/http/error-handler.js";
import { makeRateLimitKey } from "./infra/http/rate-limit-key.js";
import { appRoutes } from "./infra/http/routes.js";

const DEFAULT_RATE_LIMIT = 300;

export interface AppOptions {
  frontendUrl: string;
  trustProxyHops?: number;
  rateLimitMax?: number;
  ssrSecret?: string;
  logger?: FastifyServerOptions["logger"];
}

export function buildApp(deps: Dependencies, options: AppOptions): FastifyInstance {
  const trustedHops = options.trustProxyHops ?? 0;

  const app = fastify({
    logger: options.logger ?? false,
    trustProxy: (_address, hop) => hop < trustedHops,
  });

  app.setErrorHandler(errorHandler);
  app.decorateRequest("user", null);

  app.register(cors, {
    origin: options.frontendUrl,
    // @fastify/cors só libera GET,HEAD,POST por padrão. As rotas de update/delete
    // (PUT /reviews/:id, DELETE /reviews/:id) precisam ser listadas explicitamente,
    // senão o navegador bloqueia no preflight antes mesmo de a requisição sair.
    methods: ["GET", "POST", "PUT", "DELETE"],
  });

  app.register(rateLimit, {
    max: options.rateLimitMax ?? DEFAULT_RATE_LIMIT,
    timeWindow: "1 minute",
    keyGenerator: makeRateLimitKey(options.ssrSecret),
  });

  app.register(appRoutes, { useCases: makeUseCases(deps), tokenService: deps.tokenService });

  return app;
}
