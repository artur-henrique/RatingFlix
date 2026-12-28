import { FastifyReply, FastifyRequest } from "fastify";
import { voteOnReviewSchema, VoteOnReviewUseCase } from "../../../domain/use-cases/vote-on-review.js";
import { getAuthenticatedUser } from "../authenticated-user.js";

export class VoteOnReviewController {
  constructor(private voteOnReview: VoteOnReviewUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id: userId } = getAuthenticatedUser(request);
    const { reviewId } = voteOnReviewSchema.pick({ reviewId: true }).parse(request.params);
    const { type } = voteOnReviewSchema.pick({ type: true }).parse(request.body);

    const result = await this.voteOnReview.execute({ userId, reviewId, type });

    return reply.status(200).send(result);
  };
}
