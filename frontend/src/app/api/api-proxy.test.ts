// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./[...path]/route";
import { DELETE as signOut, POST as signIn } from "./sessions/route";

const SITE = "https://site.test";
const EXPIRES_IN_SECONDS = 3600;
const token = `header.${Buffer.from(
  JSON.stringify({ exp: Math.floor(Date.now() / 1000) + EXPIRES_IN_SECONDS })
).toString("base64url")}.signature`;

const requestHeaders = vi.hoisted(() => ({ current: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders.current }));
vi.mock("@/lib/api-client", () => ({ API_URL: "https://api.test" }));

const fetchMock = vi.fn();

function browserRequest(path: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) {
  return new NextRequest(`${SITE}${path}`, {
    ...init,
    headers: { host: "site.test", origin: SITE, cookie: `ratingflix_session=${token}; other=1`, ...init.headers },
  });
}

beforeEach(() => {
  requestHeaders.current = new Headers();
  fetchMock.mockReset().mockImplementation(async () => Response.json({ ok: true }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("requests to the API", () => {
  it("replaces the cookie with the Authorization header", async () => {
    await GET(browserRequest("/api/movies/603/reviews?mediaType=movie&page=2"));

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.test/movies/603/reviews?mediaType=movie&page=2");
    expect(options.headers).toEqual({ Authorization: `Bearer ${token}` });
  });

  it("sends the body, and the visitor's address instead of the one the browser made up", async () => {
    vi.stubEnv("SSR_SECRET", "secret");
    requestHeaders.current = new Headers({ "x-real-ip": "1.1.1.1" });

    await POST(
      browserRequest("/api/reviews", {
        method: "POST",
        body: '{"rating":5}',
        headers: { "content-type": "application/json", "x-visitor-ip": "9.9.9.9" },
      })
    );

    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
      body: '{"rating":5}',
      headers: { "Content-Type": "application/json", "x-visitor-ip": "1.1.1.1", "x-ssr-secret": "secret" },
    });
  });

  it("returns the API answer without letting it be cached", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ code: "RATE_LIMITED" }, { status: 429, headers: { "retry-after": "30", "x-internal": "1" } })
    );

    const response = await GET(browserRequest("/api/feed"));

    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ code: "RATE_LIMITED" });
    expect(response.headers.get("retry-after")).toBe("30");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-internal")).toBeNull();
  });

  it("answers 502 when the API cannot be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const response = await GET(browserRequest("/api/feed"));

    expect(response.status).toBe(502);
    expect((await response.json()).code).toBe("API_UNAVAILABLE");
  });

  it.each([
    ["a change", POST],
    ["a sign in", signIn],
    ["a sign out", signOut],
  ])("refuses %s started by another site", async (_name, handler) => {
    for (const origin of ["https://evil.test", "null", ""]) {
      const response = await handler(browserRequest("/api/reviews", { method: "POST", headers: { origin } }));
      expect(response.status).toBe(403);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("sign in and sign out", () => {
  const attempt = () => signIn(browserRequest("/api/sessions", { method: "POST", body: "{}" }));

  it("keeps the token in a cookie the page cannot read, and out of the answer", async () => {
    vi.stubEnv("NODE_ENV", "production");
    fetchMock.mockResolvedValue(Response.json({ user: { id: "1", username: "arthur" }, token }));

    const response = await attempt();
    const body = await response.text();
    const cookie = response.headers.get("set-cookie");

    expect(JSON.parse(body)).toEqual({ user: { id: "1", username: "arthur" }, expiresAt: expect.any(Number) });
    expect(JSON.parse(body).expiresAt).toBeGreaterThan(Date.now());
    expect(body).not.toContain(token);
    expect(cookie).toContain(`ratingflix_session=${token}`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toMatch(/Expires=/i);
  });

  it("does not start a session when the credentials are wrong", async () => {
    fetchMock.mockResolvedValue(Response.json({ code: "INVALID_CREDENTIALS" }, { status: 400 }));

    const response = await attempt();

    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("INVALID_CREDENTIALS");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("removes the cookie on sign out", async () => {
    const response = await signOut(browserRequest("/api/sessions", { method: "DELETE" }));

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toMatch(/ratingflix_session=;.*Max-Age=0/i);
  });
});
