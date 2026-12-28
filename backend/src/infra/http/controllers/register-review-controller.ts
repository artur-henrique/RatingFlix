import { FastifyReply, FastifyRequest } from "fastify";
import { createReviewSchema, CreateReviewUseCase } from "../../../domain/use-cases/create-review.js";
import { getAuthenticatedUser } from "../authenticated-user.js";
import { presentReview } from "../presenters/review-presenter.js";

export class RegisterReviewController {
  constructor(private createReview: CreateReviewUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id: userId } = getAuthenticatedUser(request);
    const data = createReviewSchema.omit({ userId: true }).parse(request.body);

    const { review } = await this.createReview.execute({ ...data, userId });

    return reply.status(201).send({ review: presentReview(review) });
  };
}
