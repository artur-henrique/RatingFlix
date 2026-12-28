import { z } from "zod";
import { Vote } from "../entities/vote.js";
import { VotesRepository } from "../repositories/votes-repository.js";
import { ReviewsRepository } from "../repositories/reviews-repository.js";
import { Clock } from "../services/clock.js";
import { RecalculateUserGamificationUseCase } from "./recalculate-user-gamification.js";
import { ReviewNotFoundError } from "../errors/review-not-found-error.js";
import { SelfVotingError } from "../errors/self-voting-error.js";

export const voteOnReviewSchema = z.object({
  userId: z.string().uuid("Invalid user ID format"),
  reviewId: z.string().uuid("Invalid review ID format"),
  type: z.enum(["upvote", "downvote"]),
});

type VoteOnReviewRequest = z.infer<typeof voteOnReviewSchema>;

interface VoteOnReviewResponse {
  voted: boolean; // true if a vote is active, false if toggled off
  type: "upvote" | "downvote" | null;
}

export class VoteOnReviewUseCase {
  constructor(
    private votesRepository: VotesRepository,
    private reviewsRepository: ReviewsRepository,
    private recalculateUserGamificationUseCase: RecalculateUserGamificationUseCase,
    private clock: Clock
  ) {}

  async execute(request: VoteOnReviewRequest): Promise<VoteOnReviewResponse> {
    const data = voteOnReviewSchema.parse(request);

    // 1. Verify review exists
    const review = await this.reviewsRepository.findById(data.reviewId);
    if (!review) {
      throw new ReviewNotFoundError();
    }

    // 2. Enforce business rule: Cannot vote on your own reviews!
    if (review.userId === data.userId) {
      throw new SelfVotingError();
    }

    // 3. Check for existing vote by this user on this review
    const existingVote = await this.votesRepository.findByUserAndReview(data.userId, data.reviewId);

    const isTogglingOff = existingVote?.type === data.type;

    if (isTogglingOff) {
      await this.votesRepository.delete(data.userId, data.reviewId);
    } else {
      await this.votesRepository.save(new Vote({ ...data, createdAt: this.clock() }));
    }

    // 4. The vote changes the reputation of the REVIEW OWNER, not of the voter
    await this.recalculateUserGamificationUseCase.refresh(review.userId);

    return isTogglingOff ? { voted: false, type: null } : { voted: true, type: data.type };
  }
}
