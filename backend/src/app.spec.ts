import { InjectOptions } from "fastify";
import { pino } from "pino";
import { describe, expect, it } from "vitest";
import { ExternalServiceError } from "./domain/errors/external-service-error.js";
import { MovieService } from "./domain/services/movie-service.js";
import { PinoLogger } from "./infra/services/pino-logger.js";
import { makeTestApp } from "./test/make-test-app.js";

const account = { username: "artur", email: "artur@example.com", password: "password123" };
const review = { tmdbId: "550", mediaType: "movie", rating: 5, content: "Great." };

describe("HTTP API", () => {
  describe("client errors", () => {
    it("should answer 400 to malformed JSON", async () => {
      const { app } = makeTestApp();

      const response = await app.inject({
        method: "POST",
        url: "/sessions",
        headers: { "content-type": "application/json" },
        payload: "{ not json",
      });

      expect(response.statusCode).toBe(400);
    });

    it("should answer 400 to a missing body", async () => {
      const { app } = makeTestApp();

      const response = await app.inject({ method: "POST", url: "/sessions" });

      expect(response.statusCode).toBe(400);
      expect(response.json().code).toBe("VALIDATION_ERROR");
    });

    it("should answer 415 to an unsupported content type", async () => {
      const { app } = makeTestApp();

      const response = await app.inject({
        method: "POST",
        url: "/sessions",
        headers: { "content-type": "application/xml" },
        payload: "<a/>",
      });

      expect(response.statusCode).toBe(415);
    });
  });

  it("should hide the details of an unexpected failure", async () => {
    const movieService: MovieService = {
      searchMovies: async () => {
        throw new Error("secret detail");
      },
      getMovieDetails: async () => null,
    };
    const { app } = makeTestApp({ movieService });

    const response = await app.inject("/movies/search?query=matrix");

    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain("secret detail");
  });

  it("should tell an unavailable provider apart from an internal error", async () => {
    const movieService: MovieService = {
      searchMovies: async () => {
        throw new ExternalServiceError("TMDB", new Error("timeout"));
      },
      getMovieDetails: async () => null,
    };
    const { app } = makeTestApp({ movieService });

    const response = await app.inject("/movies/search?query=matrix");

    expect(response.statusCode).toBe(502);
    expect(response.json().code).toBe("EXTERNAL_SERVICE_ERROR");
  });

  it.each(["/movies/movie/..%2Faccount", "/movies/movie/0550", "/movies/abc/reviews?mediaType=movie"])(
    "should reject the invalid TMDB ID in %s",
    async (url) => {
      const { app } = makeTestApp();

      expect((await app.inject(url)).statusCode).toBe(400);
    }
  );

  describe("authentication", () => {
    it("should register and sign in without exposing the password hash", async () => {
      const { app } = makeTestApp();

      const registered = await app.inject({ method: "POST", url: "/users", payload: account });
      const session = await app.inject({ method: "POST", url: "/sessions", payload: account });

      expect(registered.statusCode).toBe(201);
      expect(session.statusCode).toBe(200);
      expect(session.json().token).toEqual(expect.any(String));
      expect(registered.body + session.body).not.toContain("passwordHash");
    });

    it("should answer with a stable code when credentials are wrong", async () => {
      const { app } = makeTestApp();

      const response = await app.inject({ method: "POST", url: "/sessions", payload: account });

      expect(response.statusCode).toBe(400);
      expect(response.json().code).toBe("INVALID_CREDENTIALS");
    });

    it.each([undefined, "Bearer forged", "Basic abc"])("should refuse the authorization header %s", async (value) => {
      const { app } = makeTestApp();

      const response = await app.inject({ url: "/feed", headers: value ? { authorization: value } : {} });

      expect(response.statusCode).toBe(401);
    });
  });

  describe("my review", () => {
    const url = "/movies/550/reviews/me?mediaType=movie";

    it("should return only the review of who is asking", async () => {
      const { app, signIn } = makeTestApp();
      const author = await signIn("artur");
      const other = await signIn("maria");
      await app.inject({ method: "POST", url: "/reviews", headers: author.headers, payload: review });

      const asAuthor = await app.inject({ url, headers: author.headers });
      const asOther = await app.inject({ url, headers: other.headers });

      expect(asAuthor.json().review).toMatchObject({ userId: author.user.id, rating: 5 });
      expect(asOther.json()).toStrictEqual({ review: null });
    });

    it("should require authentication", async () => {
      const { app } = makeTestApp();

      expect((await app.inject(url)).statusCode).toBe(401);
    });
  });

  describe("rate limit", () => {
    it("should block repeated sign-in attempts", async () => {
      const { app } = makeTestApp();
      const attempt = () => app.inject({ method: "POST", url: "/sessions", payload: account });

      for (let i = 0; i < 10; i++) {
        expect((await attempt()).statusCode).toBe(400);
      }

      expect((await attempt()).statusCode).toBe(429);
    });

    it("should allow 300 requests a minute by default, then answer with a stable code", async () => {
      const { app } = makeTestApp();

      for (let i = 0; i < 300; i++) {
        expect((await app.inject("/")).statusCode).toBe(200);
      }
      const blocked = await app.inject("/");

      expect(blocked.statusCode).toBe(429);
      expect(blocked.json().code).toBe("RATE_LIMITED");
    });

    it("should ignore forwarded addresses when there is no trusted proxy", async () => {
      const { app } = makeTestApp({}, { rateLimitMax: 1 });
      const from = (ip: string) => app.inject({ url: "/", headers: { "x-forwarded-for": ip } });

      expect((await from("10.0.0.1")).statusCode).toBe(200);
      expect((await from("10.0.0.2")).statusCode).toBe(429);
    });

    it("should not believe addresses written before the trusted proxy", async () => {
      const { app } = makeTestApp({}, { trustProxyHops: 1, rateLimitMax: 1 });
      const from = (chain: string) => app.inject({ url: "/", headers: { "x-forwarded-for": chain } });

      expect((await from("1.1.1.1, 10.0.0.1")).statusCode).toBe(200);
      expect((await from("2.2.2.2, 10.0.0.1")).statusCode).toBe(429);
    });

    it("should count clients behind a trusted proxy separately", async () => {
      const { app } = makeTestApp({}, { trustProxyHops: 1, rateLimitMax: 1 });
      const from = (ip: string) => app.inject({ url: "/", headers: { "x-forwarded-for": ip } });

      expect((await from("10.0.0.1")).statusCode).toBe(200);
      expect((await from("10.0.0.2")).statusCode).toBe(200);
      expect((await from("10.0.0.1")).statusCode).toBe(429);
    });

    describe("requests made by the frontend server", () => {
      const ssrSecret = "a-secret-shared-with-the-frontend";
      const visit = (app: ReturnType<typeof makeTestApp>["app"], ip: string, secret?: string) =>
        app.inject({ url: "/", headers: { "x-visitor-ip": ip, ...(secret && { "x-ssr-secret": secret }) } });

      it("should count each visitor separately", async () => {
        const { app } = makeTestApp({}, { ssrSecret, rateLimitMax: 1 });

        expect((await visit(app, "1.1.1.1", ssrSecret)).statusCode).toBe(200);
        expect((await visit(app, "2001:db8::1", ssrSecret)).statusCode).toBe(200);
        expect((await visit(app, "1.1.1.1", ssrSecret)).statusCode).toBe(429);
      });

      it.each([
        ["without the secret", ssrSecret, undefined, "2.2.2.2"],
        ["with a wrong secret", ssrSecret, "wrong", "2.2.2.2"],
        ["when the API has no secret", undefined, "anything", "2.2.2.2"],
        ["when it is not an IP", ssrSecret, ssrSecret, "not-an-ip"],
      ])("should ignore the visitor address %s", async (_case, configured, sent, ip) => {
        const { app } = makeTestApp({}, { ssrSecret: configured, rateLimitMax: 1 });

        expect((await app.inject("/")).statusCode).toBe(200);
        expect((await visit(app, ip, sent)).statusCode).toBe(429);
      });
    });
  });

  describe("health", () => {
    it("should tell whether the database answers", async () => {
      const healthy = makeTestApp({}, { checkHealth: async () => {} });
      const broken = makeTestApp({}, { checkHealth: () => Promise.reject(new Error("secret detail")) });

      const down = await broken.app.inject("/health");

      expect((await healthy.app.inject("/health")).statusCode).toBe(200);
      expect(down.statusCode).toBe(503);
      expect(down.body).not.toContain("secret detail");
    });
  });

  it("should log everything about a request in JSON, under the id sent to the client", async () => {
    const lines: string[] = [];
    const logger = pino({}, { write: (line: string) => void lines.push(line) });
    const movieService: MovieService = {
      searchMovies: async () => [],
      getMovieDetails: () => Promise.reject(new Error("TMDB is down")),
    };
    const { app, signIn } = makeTestApp({ logger: new PinoLogger(logger), movieService }, { logger });
    const { headers } = await signIn("artur");

    const response = await app.inject({ method: "POST", url: "/reviews", headers, payload: review });

    const entries = lines.map((line) => JSON.parse(line));
    const reqId = response.headers["x-request-id"];
    expect(response.statusCode).toBe(201);
    expect(entries.find(({ msg }) => msg.startsWith("Failed to fetch movie snapshot"))).toMatchObject({
      reqId,
      err: { message: "TMDB is down" },
    });
    expect(entries.find(({ msg }) => msg === "request completed")).toMatchObject({ reqId });
    expect(lines.join()).not.toContain(headers.authorization);
  });

  describe("reviews", () => {
    it("should create, edit and delete a review", async () => {
      const { app, signIn } = makeTestApp();
      const { headers } = await signIn("artur");

      const created = await app.inject({ method: "POST", url: "/reviews", headers, payload: review });
      const url = `/reviews/${created.json().review.id}`;
      const updated = await app.inject({ method: "PUT", url, headers, payload: { rating: 3, content: null } });
      const deleted = await app.inject({ method: "DELETE", url, headers });

      expect(created.statusCode).toBe(201);
      expect(updated.json().review).toMatchObject({ rating: 3, movieTitle: "Clube da Luta" });
      expect(deleted.statusCode).toBe(204);
    });

    it("should refuse a second review and changes by someone else", async () => {
      const { app, signIn } = makeTestApp();
      const author = await signIn("artur");
      const other = await signIn("maria");
      const created = await app.inject({ method: "POST", url: "/reviews", headers: author.headers, payload: review });

      const repeated = await app.inject({ method: "POST", url: "/reviews", headers: author.headers, payload: review });
      const deleted = await app.inject({
        method: "DELETE",
        url: `/reviews/${created.json().review.id}`,
        headers: other.headers,
      });

      expect(repeated.statusCode).toBe(409);
      expect(deleted.statusCode).toBe(403);
    });

    it("should tell voters their own vote, and hide it from anonymous readers", async () => {
      const { app, signIn } = makeTestApp();
      const author = await signIn("artur");
      const voter = await signIn("maria");
      const created = await app.inject({ method: "POST", url: "/reviews", headers: author.headers, payload: review });
      await app.inject({
        method: "POST",
        url: `/reviews/${created.json().review.id}/votes`,
        headers: voter.headers,
        payload: { type: "upvote" },
      });

      const url = "/movies/550/reviews?mediaType=movie";
      const asVoter = await app.inject({ url, headers: voter.headers });
      const asAnonymous = await app.inject(url);

      expect(asVoter.json().reviews.items[0].votes).toEqual({ upvotes: 1, downvotes: 0, myVote: "upvote" });
      expect(asAnonymous.json().reviews.items[0].votes.myVote).toBeNull();
    });
  });

  it("should return the movie snapshot in the profile reviews", async () => {
    const { app, signIn } = makeTestApp();
    const { headers } = await signIn("artur");
    await app.inject({ method: "POST", url: "/reviews", headers, payload: review });

    const response = await app.inject("/profiles/artur");

    expect(response.json().reviews.items[0]).toMatchObject({
      movieTitle: "Clube da Luta",
      moviePosterPath: expect.stringContaining("https://"),
    });
  });

  // Rota nova nasce protegida: para ser pública, precisa entrar nesta lista.
  it("should require a login on every route that is not listed as public", async () => {
    const publicRoutes = [
      "GET /",
      "GET /health",
      "POST /users",
      "POST /sessions",
      "GET /profiles/:username",
      "GET /movies/search",
      "GET /movies/:mediaType/:id",
      "GET /movies/:tmdbId/reviews",
    ];
    const { app } = makeTestApp();
    const routes: { method: InjectOptions["method"]; url: string }[] = [];
    app.addHook("onRoute", ({ method, url }) => {
      for (const verb of [method].flat()) {
        if (verb !== "HEAD" && verb !== "OPTIONS") routes.push({ method: verb as InjectOptions["method"], url });
      }
    });
    await app.ready();

    const unprotected: string[] = [];
    for (const { method, url } of routes) {
      const response = await app.inject({ method, url: url.replace(/:\w+/g, "1") });
      const name = `${method} ${url}`;
      if (!publicRoutes.includes(name) && response.statusCode !== 401) unprotected.push(name);
    }

    expect(routes.length).toBeGreaterThan(publicRoutes.length);
    expect(unprotected).toStrictEqual([]);
  });
});
