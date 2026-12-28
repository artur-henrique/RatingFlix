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

export function getMovieReviews(tmdbId: string, mediaType: MediaType, page = 1, token?: string | null) {
  const params = new URLSearchParams({ mediaType, page: String(page) });
  return apiFetch<{ reviews: Paginated<ReviewWithAuthor> }>(
    `/movies/${tmdbId}/reviews?${params.toString()}`,
    { token }
  );
}

// review é null quando o usuário ainda não avaliou o título.
export function getMyReview(tmdbId: string, mediaType: MediaType, token: string) {
  const params = new URLSearchParams({ mediaType });
  return apiFetch<{ review: Review | null }>(`/movies/${tmdbId}/reviews/me?${params.toString()}`, { token });
}

export function createReview(payload: CreateReviewPayload, token: string) {
  return apiFetch<{ review: Review }>("/reviews", { method: "POST", body: payload, token });
}

export function updateReview(reviewId: string, payload: UpdateReviewPayload, token: string) {
  return apiFetch<{ review: Review }>(`/reviews/${reviewId}`, {
    method: "PUT",
    body: payload,
    token,
  });
}

export function deleteReview(reviewId: string, token: string) {
  return apiFetch<void>(`/reviews/${reviewId}`, { method: "DELETE", token });
}

export function voteOnReview(reviewId: string, type: VoteType, token: string) {
  return apiFetch<{ voted: boolean; type: VoteType | null }>(`/reviews/${reviewId}/votes`, {
    method: "POST",
    body: { type },
    token,
  });
}
