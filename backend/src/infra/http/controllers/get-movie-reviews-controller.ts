import { FastifyReply, FastifyRequest } from "fastify";
import { getMovieReviewsSchema, GetMovieReviewsUseCase } from "../../../domain/use-cases/get-movie-reviews.js";

export class GetMovieReviewsController {
  constructor(private getMovieReviews: GetMovieReviewsUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { tmdbId } = getMovieReviewsSchema.pick({ tmdbId: true }).parse(request.params);
    const query = getMovieReviewsSchema.omit({ tmdbId: true, requesterId: true }).parse(request.query);

    const { reviews } = await this.getMovieReviews.execute({ ...query, tmdbId, requesterId: request.user?.id });

    return reply.status(200).send({ reviews });
  };
}
