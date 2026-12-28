import { defineConfig } from "vitest/config";

const url =
  process.env.TEST_DATABASE_URL ?? "postgresql://postgres:dockerpassword@localhost:5432/ratingflix_test?schema=public";

// Os testes apagam todas as tabelas: nunca podem apontar para um banco de verdade.
if (!new URL(url).pathname.endsWith("_test")) {
  throw new Error("TEST_DATABASE_URL must point to a database whose name ends with _test.");
}

export default defineConfig({
  test: {
    include: ["src/**/*.int.spec.ts"],
    globalSetup: "src/test/integration/migrate.ts",
    env: { DATABASE_URL: url, DIRECT_URL: url },
  },
});
