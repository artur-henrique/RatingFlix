import "dotenv/config";
import { z } from "zod";

// Valores publicados neste repositório: qualquer pessoa conhece, então não
// podem assinar tokens em produção.
const PUBLIC_JWT_SECRETS = ["super-secret-default-key", "secret-key-change-me-in-production"];

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3333),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(16, "Must have at least 16 characters"),
    TMDB_API_BEARER_TOKEN: z.string().min(1),
    FRONTEND_URL: z.string().url().default("http://localhost:3000"),
    // Requisições por minuto, por IP. O servidor do Next.js conta como um único
    // IP para todas as páginas que ele renderiza: aumente conforme o tráfego.
    RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(300),
    // Quantos proxies confiáveis ficam na frente da API. Sem isso, atrás de um
    // proxy, todos os clientes teriam o mesmo IP para o limite de requisições.
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).optional(),
  })
  .refine((env) => env.NODE_ENV !== "production" || !PUBLIC_JWT_SECRETS.includes(env.JWT_SECRET), {
    path: ["JWT_SECRET"],
    message: "Must not use a value published in the repository",
  })
  .transform((env) => ({
    ...env,
    TRUST_PROXY_HOPS: env.TRUST_PROXY_HOPS ?? (env.NODE_ENV === "production" ? 1 : 0),
  }));

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`);
    throw new Error(`Invalid environment variables:\n${problems.join("\n")}`);
  }

  return result.data;
}
