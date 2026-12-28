import { defineConfig } from "vitest/config";

export default defineConfig({
  // Só os fontes: sem isto, o Vitest também roda as cópias compiladas em dist/.
  test: { include: ["src/**/*.spec.ts"], exclude: ["**/*.int.spec.ts"] },
});
