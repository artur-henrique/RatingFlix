import type { MediaType } from "@/features/catalog/types";
import type { Paginated } from "@/lib/types";

export type { Paginated };

export interface ReviewAuthor {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface Review {
  id: string;
  userId: string;
  tmdbId: string;
  mediaType: MediaType;
  rating: number;
  content: string | null;
  // Snapshot resolvido pelo backend na criação da review; null se o TMDB
  // estava fora do ar naquele momento.
  movieTitle: string | null;
  moviePosterPath: string | null;
  createdAt: string;
  updatedAt: string;
}

export type VoteType = "upvote" | "downvote";

export interface ReviewVotes {
  upvotes: number;
  downvotes: number;
  myVote: VoteType | null;
}

export interface ReviewWithAuthor extends Omit<Review, "userId"> {
  author: ReviewAuthor;
  votes: ReviewVotes;
}

export interface CreateReviewPayload {
  tmdbId: string;
  mediaType: MediaType;
  rating: number;
  content?: string;
}

export interface UpdateReviewPayload {
  rating: number;
  content?: string;
}
