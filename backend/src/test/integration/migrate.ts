import { execFileSync } from "node:child_process";
import { GlobalSetupContext } from "vitest/node";

// Cria o banco de testes, se preciso, e aplica as migrations de verdade.
export default function migrate({ config }: GlobalSetupContext) {
  execFileSync("npx", ["--no-install", "prisma", "migrate", "deploy"], {
    env: { ...process.env, ...config.env },
    stdio: "pipe",
  });
}
