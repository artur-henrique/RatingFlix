import { apiFetch } from "@/lib/api-client";
import type { Paginated } from "@/lib/types";
import type { ReviewWithAuthor } from "@/features/reviews/types";

export function toggleFollow(userId: string) {
  return apiFetch<{ following: boolean }>(`/profiles/${userId}/follow`, {
    method: "POST",
  });
}

export function getFeed(page: number) {
  const params = new URLSearchParams({ page: String(page) });
  return apiFetch<{ reviews: Paginated<ReviewWithAuthor> }>(`/feed?${params.toString()}`);
}
