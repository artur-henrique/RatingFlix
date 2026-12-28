import { z } from "zod";
import { ExternalServiceError } from "../../domain/errors/external-service-error.js";
import { MovieDetails, MovieService, SearchMovieResult } from "../../domain/services/movie-service.js";
import { MediaType, mediaTypeSchema } from "../../domain/value-objects.js";

const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p";
const DEFAULT_TIMEOUT_MS = 3000;

// Filmes usam title/release_date; séries usam name/first_air_date.
const titleSchema = z.object({
  id: z.number(),
  title: z.string().optional(),
  name: z.string().optional(),
  release_date: z.string().nullish(),
  first_air_date: z.string().nullish(),
  poster_path: z.string().nullish(),
});

// A busca também devolve pessoas e outros tipos, descartados em searchMovies.
const searchSchema = z.object({
  results: z.array(titleSchema.extend({ media_type: z.string() })),
});

const detailsSchema = titleSchema.extend({
  overview: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  vote_average: z.number().nullish(),
});

export class TmdbMovieService implements MovieService {
  constructor(
    private token: string,
    private timeoutMs = DEFAULT_TIMEOUT_MS
  ) {}

  async searchMovies(query: string): Promise<SearchMovieResult[]> {
    const params = new URLSearchParams({ query, include_adult: "false", language: "pt-BR", page: "1" });
    const data = await this.request(`/search/multi?${params}`, searchSchema);

    return (data?.results ?? []).flatMap((item) => {
      const mediaType = mediaTypeSchema.safeParse(item.media_type);
      return mediaType.success ? [{ ...toSummary(item), mediaType: mediaType.data }] : [];
    });
  }

  async getMovieDetails(id: string, mediaType: MediaType): Promise<MovieDetails | null> {
    const data = await this.request(`/${mediaType}/${encodeURIComponent(id)}?language=pt-BR`, detailsSchema);

    return (
      data && {
        ...toSummary(data),
        overview: data.overview ?? "",
        backdropPath: data.backdrop_path ? `${IMAGE_URL}/original${data.backdrop_path}` : null,
        voteAverage: data.vote_average ?? 0,
      }
    );
  }

  // null = o TMDB respondeu que não existe; qualquer outra falha vira erro.
  private async request<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
    try {
      const response = await fetch(`${BASE_URL}${path}`, {
        headers: { accept: "application/json", Authorization: `Bearer ${this.token}` },
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new Error(`TMDB answered with status ${response.status}`);
      }

      return schema.parse(await response.json());
    } catch (error) {
      throw new ExternalServiceError("TMDB", error);
    }
  }
}

function toSummary(item: z.infer<typeof titleSchema>) {
  return {
    id: String(item.id),
    title: item.title || item.name || "",
    posterPath: item.poster_path ? `${IMAGE_URL}/w500${item.poster_path}` : null,
    releaseDate: item.release_date || item.first_air_date || "",
  };
}
