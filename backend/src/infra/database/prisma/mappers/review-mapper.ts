import { Prisma, Review as PrismaReview } from "@prisma/client";
import { Review } from "../../../../domain/entities/review.js";
import { ReviewWithAuthor } from "../../../../domain/repositories/reviews-repository.js";
import { MediaType } from "../../../../domain/value-objects.js";

export const authorSelect = {
  user: { select: { id: true, username: true, avatarUrl: true } },
} satisfies Prisma.ReviewInclude;

type PrismaReviewWithAuthor = Prisma.ReviewGetPayload<{ include: typeof authorSelect }>;

export function toReview(row: PrismaReview): Review {
  return new Review({ ...row, mediaType: row.mediaType as MediaType });
}

export function toReviewWithAuthor({ user, userId: _userId, ...row }: PrismaReviewWithAuthor): ReviewWithAuthor {
  return { ...row, mediaType: row.mediaType as MediaType, author: user };
}
