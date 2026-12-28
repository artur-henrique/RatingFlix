import { FastifyReply, FastifyRequest } from "fastify";
import { getUserProfileSchema, GetUserProfileUseCase } from "../../../domain/use-cases/get-user-profile.js";
import { presentReview } from "../presenters/review-presenter.js";

export class GetUserProfileController {
  constructor(private getUserProfile: GetUserProfileUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { username } = getUserProfileSchema.pick({ username: true }).parse(request.params);
    const pagination = getUserProfileSchema.pick({ page: true, perPage: true }).parse(request.query);

    const { profile, reviews } = await this.getUserProfile.execute({
      ...pagination,
      username,
      requesterId: request.user?.id,
    });

    return reply.status(200).send({
      profile: {
        ...profile,
        badges: profile.badges.map(({ id, name, description, iconUrl }) => ({ id, name, description, iconUrl })),
      },
      reviews: { ...reviews, items: reviews.items.map(presentReview) },
    });
  };
}
