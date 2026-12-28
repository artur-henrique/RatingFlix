import { FastifyReply, FastifyRequest } from "fastify";
import { registerUserSchema, RegisterUserUseCase } from "../../../domain/use-cases/register-user.js";
import { presentUser } from "../presenters/user-presenter.js";

export class RegisterUserController {
  constructor(private registerUser: RegisterUserUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { user } = await this.registerUser.execute(registerUserSchema.parse(request.body));

    return reply.status(201).send({ user: presentUser(user) });
  };
}
