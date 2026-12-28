import { FastifyReply, FastifyRequest } from "fastify";
import { followUserSchema, FollowUserUseCase } from "../../../domain/use-cases/follow-user.js";
import { getAuthenticatedUser } from "../authenticated-user.js";
import { z } from "zod";

const paramsSchema = z.object({ userId: followUserSchema.shape.followingId });

export class FollowUserController {
  constructor(private followUser: FollowUserUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id: followerId } = getAuthenticatedUser(request);
    const { userId: followingId } = paramsSchema.parse(request.params);

    const { following } = await this.followUser.execute({ followerId, followingId });

    return reply.status(200).send({ following });
  };
}
