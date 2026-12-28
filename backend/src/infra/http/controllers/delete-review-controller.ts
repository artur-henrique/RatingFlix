import { FastifyReply, FastifyRequest } from "fastify";
import { deleteReviewSchema, DeleteReviewUseCase } from "../../../domain/use-cases/delete-review.js";
import { getAuthenticatedUser } from "../authenticated-user.js";

export class DeleteReviewController {
  constructor(private deleteReview: DeleteReviewUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id: userId } = getAuthenticatedUser(request);
    const { reviewId } = deleteReviewSchema.pick({ reviewId: true }).parse(request.params);

    await this.deleteReview.execute({ reviewId, userId });

    return reply.status(204).send();
  };
}
