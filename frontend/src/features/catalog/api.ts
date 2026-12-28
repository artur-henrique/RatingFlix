import { apiFetch } from "@/lib/api-client";
import type { MediaType, MovieDetails, SearchResult } from "./types";

export function searchMovies(query: string, headers?: Record<string, string>) {
  return apiFetch<{ movies: SearchResult[] }>(`/movies/search?query=${encodeURIComponent(query)}`, { headers });
}

export function getMovieDetails(mediaType: MediaType, id: string, headers?: Record<string, string>) {
  return apiFetch<{ movie: MovieDetails }>(`/movies/${mediaType}/${id}`, { headers });
}
