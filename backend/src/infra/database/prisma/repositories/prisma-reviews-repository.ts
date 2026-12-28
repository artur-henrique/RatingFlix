import { Prisma } from "@prisma/client";
import { prisma } from "../../../../shared/infra/database/prisma.js";
import { ReviewAlreadyExistsError } from "../../../../domain/errors/review-already-exists-error.js";
import { ReviewNotFoundError } from "../../../../domain/errors/review-not-found-error.js";
import { isMissingRecord, isUniqueViolation } from "../errors.js";
import { Review } from "../../../../domain/entities/review.js";
import { ReviewsRepository, ReviewWithAuthor } from "../../../../domain/repositories/reviews-repository.js";
import { authorSelect, toReview, toReviewWithAuthor } from "../mappers/review-mapper.js";
import { Paginated, PaginationParams } from "../../../../domain/repositories/pagination.js";
import { MediaType } from "../../../../domain/value-objects.js";

// O id desempata datas iguais: sem ele, uma review poderia se repetir ou sumir
// entre duas páginas.
const NEWEST_FIRST: Prisma.ReviewOrderByWithRelationInput[] = [{ createdAt: "desc" }, { id: "desc" }];

export class PrismaReviewsRepository implements ReviewsRepository {
  async create(review: Review): Promise<Review> {
    try {
      await prisma.review.create({
        data: {
          id: review.id,
          userId: review.userId,
          tmdbId: review.tmdbId,
          mediaType: review.mediaType,
          rating: review.rating,
          content: review.content,
          movieTitle: review.movieTitle,
          moviePosterPath: review.moviePosterPath,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
        },
      });
    } catch (error) {
      throw isUniqueViolation(error) ? new ReviewAlreadyExistsError() : error;
    }

    return review;
  }

  async save(review: Review): Promise<Review> {
    try {
      await prisma.review.update({
        where: { id: review.id },
        data: {
          rating: review.rating,
          content: review.content,
          updatedAt: review.updatedAt,
        },
      });
    } catch (error) {
      throw isMissingRecord(error) ? new ReviewNotFoundError() : error;
    }

    return review;
  }

  async delete(id: string): Promise<void> {
    await prisma.review.deleteMany({
      where: { id },
    });
  }

  async findById(id: string): Promise<Review | null> {
    const review = await prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      return null;
    }

    return toReview(review);
  }

  async findByUserAndMedia(userId: string, tmdbId: string, mediaType: MediaType): Promise<Review | null> {
    const review = await prisma.review.findFirst({
      where: {
        userId,
        tmdbId,
        mediaType,
      },
    });

    if (!review) {
      return null;
    }

    return toReview(review);
  }

  async countByUserId(userId: string, since?: Date): Promise<number> {
    return prisma.review.count({ where: { userId, createdAt: { gte: since } } });
  }

  async findAuthorIds(limit: number, after?: string): Promise<string[]> {
    const authors = await prisma.review.groupBy({
      by: ["userId"],
      where: { userId: { gt: after } },
      orderBy: { userId: "asc" },
      take: limit,
    });

    return authors.map(({ userId }) => userId);
  }

  async findManyByMoviePaginated(
    tmdbId: string,
    mediaType: MediaType,
    { page, perPage }: PaginationParams
  ): Promise<Paginated<ReviewWithAuthor>> {
    const where = { tmdbId, mediaType };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: authorSelect,
        orderBy: NEWEST_FIRST,
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.review.count({ where }),
    ]);

    return {
      items: reviews.map(toReviewWithAuthor),
      total,
      page,
      perPage,
    };
  }

  async findManyByAuthorsPaginated(
    authorIds: string[],
    { page, perPage }: PaginationParams
  ): Promise<Paginated<ReviewWithAuthor>> {
    const where = { userId: { in: authorIds } };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: authorSelect,
        orderBy: NEWEST_FIRST,
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.review.count({ where }),
    ]);

    return {
      items: reviews.map(toReviewWithAuthor),
      total,
      page,
      perPage,
    };
  }

  async findManyByUserIdPaginated(userId: string, { page, perPage }: PaginationParams): Promise<Paginated<Review>> {
    const where = { userId };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: NEWEST_FIRST,
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.review.count({ where }),
    ]);

    return {
      items: reviews.map(toReview),
      total,
      page,
      perPage,
    };
  }
}
