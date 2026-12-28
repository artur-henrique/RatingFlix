import { z } from "zod";
import { Review } from "../entities/review.js";
import { ReviewsRepository } from "../repositories/reviews-repository.js";
import { mediaTypeSchema, tmdbIdSchema } from "../value-objects.js";

export const getMyReviewSchema = z.object({
  userId: z.string().uuid("Invalid user ID format"),
  tmdbId: tmdbIdSchema,
  mediaType: mediaTypeSchema,
});

type GetMyReviewRequest = z.infer<typeof getMyReviewSchema>;

interface GetMyReviewResponse {
  review: Review | null; // null = o usuário ainda não avaliou este título
}

export class GetMyReviewUseCase {
  constructor(private reviewsRepository: ReviewsRepository) {}

  async execute(request: GetMyReviewRequest): Promise<GetMyReviewResponse> {
    const { userId, tmdbId, mediaType } = getMyReviewSchema.parse(request);

    return { review: await this.reviewsRepository.findByUserAndMedia(userId, tmdbId, mediaType) };
  }
}
