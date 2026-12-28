import { afterEach, describe, expect, it, vi } from "vitest";
import { ExternalServiceError } from "../../domain/errors/external-service-error.js";
import { TmdbMovieService } from "./tmdb-movie-service.js";

function stubFetch(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("TmdbMovieService", () => {
  const sut = new TmdbMovieService("token", 20);

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should keep only movies and series from the search", async () => {
    stubFetch({
      results: [
        { id: 603, media_type: "movie", title: "Matrix", release_date: "1999-03-31", poster_path: "/m.jpg" },
        { id: 1396, media_type: "tv", name: "Breaking Bad", first_air_date: "2008-01-20", poster_path: null },
        { id: 6384, media_type: "person", name: "Keanu Reeves" },
      ],
    });

    expect(await sut.searchMovies("matrix")).toStrictEqual([
      {
        id: "603",
        title: "Matrix",
        posterPath: "https://image.tmdb.org/t/p/w500/m.jpg",
        releaseDate: "1999-03-31",
        mediaType: "movie",
      },
      { id: "1396", title: "Breaking Bad", posterPath: null, releaseDate: "2008-01-20", mediaType: "tv" },
    ]);
  });

  it("should return null when the title does not exist", async () => {
    stubFetch({}, 404);

    expect(await sut.getMovieDetails("1", "movie")).toBeNull();
  });

  it("should not let the ID escape its place in the URL", async () => {
    const fetchMock = stubFetch({}, 404);

    await sut.getMovieDetails("../account", "movie");

    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/movie/..%2Faccount?"), expect.anything());
  });

  it.each([401, 429, 500])("should report status %i as an unavailable service", async (status) => {
    stubFetch({}, status);

    await expect(sut.searchMovies("matrix")).rejects.toBeInstanceOf(ExternalServiceError);
  });

  it("should refuse an answer in an unexpected shape", async () => {
    stubFetch({ results: [{ id: "not-a-number", media_type: "movie" }] });

    await expect(sut.searchMovies("matrix")).rejects.toBeInstanceOf(ExternalServiceError);
  });

  it("should give up when TMDB takes too long", async () => {
    vi.stubGlobal(
      "fetch",
      (_url: string, { signal }: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(signal.reason)))
    );

    await expect(sut.getMovieDetails("603", "movie")).rejects.toBeInstanceOf(ExternalServiceError);
  });
});
