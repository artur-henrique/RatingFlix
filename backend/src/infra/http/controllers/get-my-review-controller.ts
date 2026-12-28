import { FastifyReply, FastifyRequest } from "fastify";
import { getMyReviewSchema, GetMyReviewUseCase } from "../../../domain/use-cases/get-my-review.js";
import { getAuthenticatedUser } from "../authenticated-user.js";
import { presentReview } from "../presenters/review-presenter.js";

export class GetMyReviewController {
  constructor(private getMyReview: GetMyReviewUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id: userId } = getAuthenticatedUser(request);
    const { tmdbId } = getMyReviewSchema.pick({ tmdbId: true }).parse(request.params);
    const { mediaType } = getMyReviewSchema.pick({ mediaType: true }).parse(request.query);

    const { review } = await this.getMyReview.execute({ userId, tmdbId, mediaType });

    return reply.status(200).send({ review: review && presentReview(review) });
  };
}
