import { Review } from "../../../domain/entities/review.js";

export function presentReview(review: Review) {
  return {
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
  };
}
