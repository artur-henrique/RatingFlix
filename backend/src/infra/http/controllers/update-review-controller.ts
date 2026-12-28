import { FastifyReply, FastifyRequest } from "fastify";
import { updateReviewSchema, UpdateReviewUseCase } from "../../../domain/use-cases/update-review.js";
import { getAuthenticatedUser } from "../authenticated-user.js";
import { presentReview } from "../presenters/review-presenter.js";

export class UpdateReviewController {
  constructor(private updateReview: UpdateReviewUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id: userId } = getAuthenticatedUser(request);
    const { reviewId } = updateReviewSchema.pick({ reviewId: true }).parse(request.params);
    const data = updateReviewSchema.pick({ rating: true, content: true }).parse(request.body);

    const { review } = await this.updateReview.execute({ ...data, reviewId, userId });

    return reply.status(200).send({ review: presentReview(review) });
  };
}
