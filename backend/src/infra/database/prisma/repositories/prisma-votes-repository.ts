import { prisma } from "../../../../shared/infra/database/prisma.js";
import { ReviewNotFoundError } from "../../../../domain/errors/review-not-found-error.js";
import { isMissingRelation } from "../errors.js";
import { Vote } from "../../../../domain/entities/vote.js";
import { ReviewVoteSummary, VotesRepository } from "../../../../domain/repositories/votes-repository.js";

// O CHECK da tabela só aceita estes dois valores.
type VoteType = Vote["type"];

export class PrismaVotesRepository implements VotesRepository {
  async save(vote: Vote): Promise<Vote> {
    const { id, userId, reviewId, type, createdAt } = vote;

    try {
      await prisma.vote.upsert({
        where: { userId_reviewId: { userId, reviewId } },
        create: { id, userId, reviewId, type, createdAt },
        update: { type },
      });
    } catch (error) {
      // A crítica foi excluída entre a checagem do use case e a gravação.
      throw isMissingRelation(error, "review_id") ? new ReviewNotFoundError() : error;
    }

    return vote;
  }

  async delete(userId: string, reviewId: string): Promise<void> {
    await prisma.vote.deleteMany({ where: { userId, reviewId } });
  }

  async findByUserAndReview(userId: string, reviewId: string): Promise<Vote | null> {
    const vote = await prisma.vote.findFirst({
      where: {
        userId,
        reviewId,
      },
    });

    if (!vote) {
      return null;
    }

    return new Vote({
      id: vote.id,
      userId: vote.userId,
      reviewId: vote.reviewId,
      type: vote.type as VoteType,
      createdAt: vote.createdAt,
    });
  }

  async countVotesByReviewOwner(userId: string): Promise<number> {
    const count = await prisma.vote.count({
      where: {
        review: {
          userId,
        },
        type: "upvote",
      },
    });

    return count;
  }

  async countAndUserVoteByReviewIds(
    reviewIds: string[],
    userId?: string
  ): Promise<Map<string, ReviewVoteSummary>> {
    const result = new Map<string, ReviewVoteSummary>();
    if (reviewIds.length === 0) {
      return result;
    }

    for (const reviewId of reviewIds) {
      result.set(reviewId, { upvotes: 0, downvotes: 0, myVote: null });
    }

    const [counts, myVotes] = await Promise.all([
      prisma.vote.groupBy({
        by: ["reviewId", "type"],
        where: { reviewId: { in: reviewIds } },
        _count: true,
      }),
      userId
        ? prisma.vote.findMany({
            where: { userId, reviewId: { in: reviewIds } },
            select: { reviewId: true, type: true },
          })
        : [],
    ]);

    for (const { reviewId, type, _count } of counts) {
      const summary = result.get(reviewId);
      if (summary) summary[type === "upvote" ? "upvotes" : "downvotes"] = _count;
    }

    for (const { reviewId, type } of myVotes) {
      const summary = result.get(reviewId);
      if (summary) summary.myVote = type as VoteType;
    }

    return result;
  }
}
