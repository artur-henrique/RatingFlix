import "dotenv/config";
import { z } from "zod";

// Valores publicados neste repositório: qualquer pessoa conhece, então não
// podem assinar tokens em produção.
const PUBLIC_JWT_SECRETS = ["super-secret-default-key", "secret-key-change-me-in-production"];

// Variável criada e deixada vazia no painel conta como não definida: sem isto,
// z.coerce.number() leria "" como 0.
function emptyAsMissing<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => (value === "" ? undefined : value), schema);
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3333),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(16, "Must have at least 16 characters"),
    TMDB_API_BEARER_TOKEN: z.string().min(1),
    // O navegador envia a origem sem barra nem caminho: o CORS compara texto.
    FRONTEND_URL: emptyAsMissing(
      z
        .string()
        .url()
        .transform((url) => new URL(url).origin)
        .optional()
    ),
    // Requisições por minuto, por IP. Sem SSR_SECRET, todos os visitantes do site
    // contam como um só: os pedidos deles chegam pelo servidor do Next.js.
    RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(300),
    // Quantos proxies confiáveis ficam na frente da API. Sem isso, atrás de um
    // proxy, todos os clientes teriam o mesmo IP para o limite de requisições.
    TRUST_PROXY_HOPS: emptyAsMissing(z.coerce.number().int().min(0).optional()),
    // Prova que o IP do visitante foi informado pelo servidor do Next.js. O mesmo
    // valor precisa estar no frontend.
    SSR_SECRET: emptyAsMissing(z.string().min(32, "Must have at least 32 characters").optional()),
  })
  .refine((env) => env.NODE_ENV !== "production" || !PUBLIC_JWT_SECRETS.includes(env.JWT_SECRET), {
    path: ["JWT_SECRET"],
    message: "Must not use a value published in the repository",
  })
  // Em produção não há palpite seguro: um valor errado bloqueia o site (CORS)
  // ou deixa falsificar o IP (limite de requisições).
  .superRefine((env, context) => {
    if (env.NODE_ENV !== "production") return;

    for (const name of ["FRONTEND_URL", "TRUST_PROXY_HOPS"] as const) {
      if (env[name] === undefined) {
        context.addIssue({ code: "custom", path: [name], message: "Required in production" });
      }
    }
  })
  .transform((env) => ({
    ...env,
    FRONTEND_URL: env.FRONTEND_URL ?? "http://localhost:3000",
    TRUST_PROXY_HOPS: env.TRUST_PROXY_HOPS ?? 0,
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
