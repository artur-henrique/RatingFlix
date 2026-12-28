import { FastifyReply, FastifyRequest } from "fastify";
import { getMovieDetailsSchema, GetMovieDetailsUseCase } from "../../../domain/use-cases/get-movie-details.js";

export class GetMovieDetailsController {
  constructor(private getMovieDetails: GetMovieDetailsUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { movie } = await this.getMovieDetails.execute(getMovieDetailsSchema.parse(request.params));

    if (!movie) {
      return reply.status(404).send({ message: "Movie or series details not found.", code: "MOVIE_NOT_FOUND" });
    }

    return reply.status(200).send({ movie });
  };
}
