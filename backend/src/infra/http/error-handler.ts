import { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import { ExternalServiceError } from "../../domain/errors/external-service-error.js";
import { InvalidCredentialsError } from "../../domain/errors/invalid-credentials-error.js";
import { NotReviewOwnerError } from "../../domain/errors/not-review-owner-error.js";
import { ReviewAlreadyExistsError } from "../../domain/errors/review-already-exists-error.js";
import { ReviewNotFoundError } from "../../domain/errors/review-not-found-error.js";
import { SelfFollowingError } from "../../domain/errors/self-following-error.js";
import { SelfVotingError } from "../../domain/errors/self-voting-error.js";
import { UnauthorizedError } from "../../domain/errors/unauthorized-error.js";
import { UserAlreadyExistsError } from "../../domain/errors/user-already-exists-error.js";
import { UserNotFoundError } from "../../domain/errors/user-not-found-error.js";

interface HttpError {
  type: new (...args: never[]) => Error;
  status: number;
  code: string; // estável: o frontend escolhe a mensagem por ele, não pelo texto
}

const DOMAIN_ERRORS: HttpError[] = [
  { type: InvalidCredentialsError, status: 400, code: "INVALID_CREDENTIALS" },
  { type: SelfVotingError, status: 400, code: "SELF_VOTING" },
  { type: SelfFollowingError, status: 400, code: "SELF_FOLLOWING" },
  { type: UnauthorizedError, status: 401, code: "UNAUTHORIZED" },
  { type: NotReviewOwnerError, status: 403, code: "NOT_REVIEW_OWNER" },
  { type: ReviewNotFoundError, status: 404, code: "REVIEW_NOT_FOUND" },
  { type: UserNotFoundError, status: 404, code: "USER_NOT_FOUND" },
  { type: ReviewAlreadyExistsError, status: 409, code: "REVIEW_ALREADY_EXISTS" },
  { type: UserAlreadyExistsError, status: 409, code: "USER_ALREADY_EXISTS" },
];

export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof ZodError) {
    return reply.status(400).send({
      message: "Validation error.",
      code: "VALIDATION_ERROR",
      issues: error.format(),
    });
  }

  const domainError = DOMAIN_ERRORS.find(({ type }) => error instanceof type);
  if (domainError) {
    return reply.status(domainError.status).send({ message: error.message, code: domainError.code });
  }

  if (error instanceof ExternalServiceError) {
    request.log.error({ err: error }, "External service failure");
    return reply.status(502).send({ message: error.message, code: "EXTERNAL_SERVICE_ERROR" });
  }

  // Erros do próprio Fastify causados pelo cliente: JSON malformado (400),
  // corpo grande demais (413), content-type não suportado (415)...
  if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
    // O erro do limite de requisições não vem com código próprio.
    const code = error.statusCode === 429 ? "RATE_LIMITED" : error.code;
    return reply.status(error.statusCode).send({ message: error.message, code });
  }

  request.log.error({ err: error }, "Unhandled error");

  return reply.status(500).send({ message: "Internal server error.", code: "INTERNAL_ERROR" });
}
