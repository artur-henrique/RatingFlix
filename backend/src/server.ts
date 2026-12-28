import { pino } from "pino";
import { buildApp } from "./app.js";
import { makeDependencies, makeUseCases } from "./container.js";
import { parseEnv } from "./env.js";
import { PinoLogger } from "./infra/services/pino-logger.js";
import { prisma } from "./shared/infra/database/prisma.js";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const logger = pino();

async function start() {
  const env = parseEnv(process.env);

  prisma.$on("error", ({ message, target }) => logger.error({ target }, message));
  prisma.$on("warn", ({ message, target }) => logger.warn({ target }, message));

  const deps = makeDependencies(env, new PinoLogger(logger));
  const app = buildApp(deps, {
    frontendUrl: env.FRONTEND_URL,
    trustProxyHops: env.TRUST_PROXY_HOPS,
    rateLimitMax: env.RATE_LIMIT_MAX,
    ssrSecret: env.SSR_SECRET,
    logger,
    checkHealth: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
  });

  await app.listen({ port: env.PORT, host: "0.0.0.0" });

  const refreshBadges = () =>
    makeUseCases(deps)
      .refreshActivityBadges.execute()
      .catch((error: unknown) => logger.error({ err: error }, "Failed to refresh activity badges"));

  await refreshBadges();
  setInterval(refreshBadges, ONE_DAY_MS);
}

start().catch((error: unknown) => {
  logger.fatal({ err: error }, "Failed to start the API");
  process.exit(1);
});
