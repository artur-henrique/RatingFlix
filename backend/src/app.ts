import { randomUUID } from "node:crypto";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { fastify, FastifyBaseLogger, FastifyInstance } from "fastify";
import { Dependencies, makeUseCases } from "./container.js";
import { errorHandler } from "./infra/http/error-handler.js";
import { makeRateLimitKey } from "./infra/http/rate-limit-key.js";
import { requestContext } from "./infra/http/request-context.js";
import { appRoutes } from "./infra/http/routes.js";

const DEFAULT_RATE_LIMIT = 300;

export interface AppOptions {
  frontendUrl: string;
  trustProxyHops?: number;
  rateLimitMax?: number;
  ssrSecret?: string;
  logger?: FastifyBaseLogger;
  checkHealth?: () => Promise<void>;
}

export function buildApp(deps: Dependencies, options: AppOptions): FastifyInstance {
  const trustedHops = options.trustProxyHops ?? 0;

  const app = fastify({
    ...(options.logger ? { loggerInstance: options.logger } : {}),
    // Único entre reinícios, ao contrário do contador padrão ("req-1").
    genReqId: () => randomUUID(),
    trustProxy: (_address, hop) => hop < trustedHops,
  });

  app.setErrorHandler(errorHandler);
  app.decorateRequest("user", null);

  app.addHook("onRequest", async (request, reply) => {
    reply.header("x-request-id", request.id);
  });
  // Depois de o corpo ser lido, porque a leitura perde o contexto.
  app.addHook("preValidation", (request, _reply, done) => requestContext.run({ reqId: request.id }, done));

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

  app.register(async (instance) => {
    // Para a hospedagem saber se a API está pronta: sem banco, não está.
    instance.get("/health", async (request, reply) => {
      try {
        await options.checkHealth?.();
        return { status: "ok" };
      } catch (error) {
        request.log.error({ err: error }, "Health check failed");
        return reply.status(503).send({ status: "unavailable" });
      }
    });
  });

  app.register(appRoutes, { useCases: makeUseCases(deps), tokenService: deps.tokenService });

  return app;
}
