import type { QueryClient } from "@tanstack/react-query";
import type { MediaType } from "@/features/catalog/types";
import type { Paginated, ReviewVotes, ReviewWithAuthor } from "./types";

type ViewerId = string | undefined;

const MOVIE_REVIEWS = "movie-reviews";
const MY_REVIEW = "my-review";
const FEED = "feed";

// O id de quem está vendo faz parte da chave porque a resposta depende dele
// (myVote, minha crítica, feed).
export const reviewKeys = {
  movie: (tmdbId: string, mediaType: MediaType) => [MOVIE_REVIEWS, tmdbId, mediaType] as const,
  moviePage: (tmdbId: string, mediaType: MediaType, viewerId: ViewerId, page: number) =>
    [MOVIE_REVIEWS, tmdbId, mediaType, viewerId, page] as const,
  mine: (tmdbId: string, mediaType: MediaType, viewerId: ViewerId) =>
    [MY_REVIEW, tmdbId, mediaType, viewerId] as const,
  feedPage: (viewerId: ViewerId, page: number) => [FEED, viewerId, page] as const,
};

interface ReviewsPage {
  reviews: Paginated<ReviewWithAuthor>;
}

// A mesma crítica pode estar em cache na página do filme e no feed.
export function updateCachedVotes(
  queryClient: QueryClient,
  reviewId: string,
  update: (votes: ReviewVotes) => ReviewVotes
) {
  for (const key of [MOVIE_REVIEWS, FEED]) {
    queryClient.setQueriesData<ReviewsPage>({ queryKey: [key] }, (data) => {
      if (!data) return data;

      const items = data.reviews.items.map((review) =>
        review.id === reviewId ? { ...review, votes: update(review.votes) } : review
      );
      return { reviews: { ...data.reviews, items } };
    });
  }
}
