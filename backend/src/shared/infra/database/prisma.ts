import { PrismaClient } from "@prisma/client";

// Erros e avisos saem como eventos: quem inicia a API os envia para o logger.
export const prisma = new PrismaClient({
  log: [
    { level: "error", emit: "event" },
    { level: "warn", emit: "event" },
    ...(process.env.NODE_ENV === "development" ? [{ level: "query", emit: "stdout" } as const] : []),
  ],
});
