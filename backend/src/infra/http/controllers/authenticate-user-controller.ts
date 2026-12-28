import { FastifyReply, FastifyRequest } from "fastify";
import { authenticateUserSchema, AuthenticateUserUseCase } from "../../../domain/use-cases/authenticate-user.js";
import { presentUser } from "../presenters/user-presenter.js";

export class AuthenticateUserController {
  constructor(private authenticateUser: AuthenticateUserUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { user, token } = await this.authenticateUser.execute(authenticateUserSchema.parse(request.body));

    return reply.status(200).send({ user: presentUser(user), token });
  };
}
