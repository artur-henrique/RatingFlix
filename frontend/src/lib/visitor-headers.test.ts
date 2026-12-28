import { afterEach, describe, expect, it, vi } from "vitest";
import { visitorHeaders } from "./visitor-headers";

const requestHeaders = vi.hoisted(() => ({ current: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders.current }));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("visitorHeaders", () => {
  it("identifies the visitor to the API", async () => {
    vi.stubEnv("SSR_SECRET", "secret");
    requestHeaders.current = new Headers({ "x-real-ip": "1.1.1.1" });

    expect(await visitorHeaders()).toEqual({ "x-ssr-secret": "secret", "x-visitor-ip": "1.1.1.1" });
  });

  it.each([
    ["the secret", "", { "x-real-ip": "1.1.1.1" }],
    ["the address", "secret", {}],
  ])("sends nothing without %s", async (_missing, secret, headers) => {
    vi.stubEnv("SSR_SECRET", secret);
    requestHeaders.current = new Headers(headers as Record<string, string>);

    expect(await visitorHeaders()).toEqual({});
  });
});
