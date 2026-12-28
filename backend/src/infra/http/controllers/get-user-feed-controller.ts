import { FastifyReply, FastifyRequest } from "fastify";
import { getUserFeedSchema, GetUserFeedUseCase } from "../../../domain/use-cases/get-user-feed.js";
import { getAuthenticatedUser } from "../authenticated-user.js";

export class GetUserFeedController {
  constructor(private getUserFeed: GetUserFeedUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id: userId } = getAuthenticatedUser(request);
    const pagination = getUserFeedSchema.omit({ userId: true }).parse(request.query);

    const { reviews } = await this.getUserFeed.execute({ ...pagination, userId });

    return reply.status(200).send({ reviews });
  };
}
