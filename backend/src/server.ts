import { buildApp } from "./app.js";
import { makeDependencies, makeUseCases } from "./container.js";
import { parseEnv } from "./env.js";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

async function start() {
  const env = parseEnv(process.env);

  const deps = makeDependencies(env);
  const app = buildApp(deps, {
    frontendUrl: env.FRONTEND_URL,
    trustProxyHops: env.TRUST_PROXY_HOPS,
    rateLimitMax: env.RATE_LIMIT_MAX,
    ssrSecret: env.SSR_SECRET,
    logger: true,
  });

  await app.listen({ port: env.PORT, host: "0.0.0.0" });

  const refreshBadges = () =>
    makeUseCases(deps)
      .refreshActivityBadges.execute()
      .catch((error: unknown) => app.log.error({ err: error }, "Failed to refresh activity badges"));

  await refreshBadges();
  setInterval(refreshBadges, ONE_DAY_MS);
}

start().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
