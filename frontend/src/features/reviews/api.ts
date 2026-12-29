import { apiFetch } from "@/lib/api-client";
import type { MediaType } from "@/features/catalog/types";
import type {
  CreateReviewPayload,
  Paginated,
  Review,
  ReviewWithAuthor,
  UpdateReviewPayload,
  VoteType,
} from "./types";

export function getMovieReviews(tmdbId: string, mediaType: MediaType, page = 1) {
  const params = new URLSearchParams({ mediaType, page: String(page) });
  return apiFetch<{ reviews: Paginated<ReviewWithAuthor> }>(
    `/movies/${tmdbId}/reviews?${params.toString()}`
  );
}

// review é null quando o usuário ainda não avaliou o título.
export function getMyReview(tmdbId: string, mediaType: MediaType) {
  const params = new URLSearchParams({ mediaType });
  return apiFetch<{ review: Review | null }>(`/movies/${tmdbId}/reviews/me?${params.toString()}`);
}

export function createReview(payload: CreateReviewPayload) {
  return apiFetch<{ review: Review }>("/reviews", { method: "POST", body: payload });
}

export function updateReview(reviewId: string, payload: UpdateReviewPayload) {
  return apiFetch<{ review: Review }>(`/reviews/${reviewId}`, {
    method: "PUT",
    body: payload,
  });
}

export function deleteReview(reviewId: string) {
  return apiFetch<void>(`/reviews/${reviewId}`, { method: "DELETE" });
}

export function voteOnReview(reviewId: string, type: VoteType) {
  return apiFetch<{ voted: boolean; type: VoteType | null }>(`/reviews/${reviewId}/votes`, {
    method: "POST",
    body: { type },
  });
}
