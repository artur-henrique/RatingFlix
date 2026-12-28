import { z } from "zod";
import { mediaTypeSchema, tmdbIdSchema } from "../value-objects.js";
import { MovieDetails, MovieService } from "../services/movie-service.js";

export const getMovieDetailsSchema = z.object({
  id: tmdbIdSchema,
  mediaType: mediaTypeSchema,
});

type GetMovieDetailsRequest = z.infer<typeof getMovieDetailsSchema>;

interface GetMovieDetailsResponse {
  movie: MovieDetails | null;
}

export class GetMovieDetailsUseCase {
  constructor(private movieService: MovieService) {}

  async execute(request: GetMovieDetailsRequest): Promise<GetMovieDetailsResponse> {
    const { id, mediaType } = getMovieDetailsSchema.parse(request);
    const movie = await this.movieService.getMovieDetails(id, mediaType);
    return { movie };
  }
}
