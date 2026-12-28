import { describe, expect, it } from "vitest";
import { parseEnv } from "./env.js";

const validEnv = {
  DATABASE_URL: "postgresql://localhost/db",
  JWT_SECRET: "a-private-secret-value",
  TMDB_API_BEARER_TOKEN: "token",
};

describe("parseEnv", () => {
  it("should apply defaults to optional variables", () => {
    expect(parseEnv(validEnv)).toMatchObject({
      NODE_ENV: "development",
      PORT: 3333,
      FRONTEND_URL: "http://localhost:3000",
      TRUST_PROXY_HOPS: 0,
    });
  });

  it.each(["DATABASE_URL", "JWT_SECRET", "TMDB_API_BEARER_TOKEN"])("should reject a missing %s", (name) => {
    expect(() => parseEnv({ ...validEnv, [name]: undefined })).toThrow(name);
  });

  it("should reject a public JWT secret in production", () => {
    const env = { ...validEnv, NODE_ENV: "production", JWT_SECRET: "super-secret-default-key" };

    expect(() => parseEnv(env)).toThrow("JWT_SECRET");
  });

  it("should never print the rejected value", () => {
    let message = "";
    try {
      parseEnv({ ...validEnv, JWT_SECRET: "hunter2" });
    } catch (error) {
      message = String(error);
    }

    expect(message).toContain("JWT_SECRET");
    expect(message).not.toContain("hunter2");
  });

  it("should refuse a short SSR secret, but work without one", () => {
    expect(() => parseEnv({ ...validEnv, SSR_SECRET: "short" })).toThrow("SSR_SECRET");
    expect(parseEnv({ ...validEnv, SSR_SECRET: "" }).SSR_SECRET).toBeUndefined();
  });

  const production = {
    ...validEnv,
    NODE_ENV: "production",
    FRONTEND_URL: "https://ratingflix.example",
    TRUST_PROXY_HOPS: "1",
  };

  it("should accept a complete production configuration", () => {
    expect(parseEnv(production)).toMatchObject({ FRONTEND_URL: "https://ratingflix.example", TRUST_PROXY_HOPS: 1 });
  });

  it.each(["FRONTEND_URL", "TRUST_PROXY_HOPS"])("should require %s in production instead of guessing", (name) => {
    expect(() => parseEnv({ ...production, [name]: undefined })).toThrow(name);
  });

  it.each(["FRONTEND_URL", "TRUST_PROXY_HOPS"])("should treat an empty %s as missing", (name) => {
    expect(() => parseEnv({ ...production, [name]: "" })).toThrow(`${name}: Required in production`);
  });

  it("should keep only the origin of the frontend URL, as browsers send it", () => {
    expect(parseEnv({ ...validEnv, FRONTEND_URL: "https://ratingflix.example/" }).FRONTEND_URL).toBe(
      "https://ratingflix.example"
    );
  });
});
