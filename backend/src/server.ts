import { buildApp } from "./app.js";
import { makeDependencies } from "./container.js";
import { parseEnv } from "./env.js";

async function start() {
  const env = parseEnv(process.env);

  const app = buildApp(makeDependencies(env), {
    frontendUrl: env.FRONTEND_URL,
    trustProxyHops: env.TRUST_PROXY_HOPS,
    rateLimitMax: env.RATE_LIMIT_MAX,
    logger: true,
  });

  await app.listen({ port: env.PORT, host: "0.0.0.0" });
}

start().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
