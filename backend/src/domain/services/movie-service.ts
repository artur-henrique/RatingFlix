import { MediaType } from "../value-objects.js";

export interface MovieDetails {
  id: string;
  title: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string;
  voteAverage: number;
}

export interface SearchMovieResult {
  id: string;
  title: string;
  posterPath: string | null;
  releaseDate: string;
  mediaType: MediaType;
}

export interface MovieService {
  searchMovies(query: string): Promise<SearchMovieResult[]>;
  getMovieDetails(id: string, mediaType: MediaType): Promise<MovieDetails | null>;
}
