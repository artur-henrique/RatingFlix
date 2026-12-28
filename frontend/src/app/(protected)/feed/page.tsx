"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/auth-context";
import { getFeed } from "@/features/social/api";
import { ReviewCard } from "@/features/reviews/review-card";
import { requireToken } from "@/features/auth/require-token";
import { keepPreviousPage, reviewKeys } from "@/features/reviews/review-queries";
import { getTotalPages } from "@/lib/pagination";
import { Pagination } from "@/components/shared/pagination";
import { QueryErrorNotice } from "@/components/shared/query-error-notice";

export default function FeedPage() {
  const { user, token } = useAuth();
  const [page, setPage] = useState(1);

  const feedKey = reviewKeys.feedPage(user?.id, page);

  const { data, isLoading, isPlaceholderData, isError, refetch } = useQuery({
    queryKey: feedKey,
    placeholderData: keepPreviousPage(feedKey),
    queryFn: () => getFeed(page, requireToken(token)),
  });

  const reviews = data?.reviews;
  const totalPages = reviews ? getTotalPages(reviews) : 1;

  // Críticas podem ser excluídas enquanto alguém navega pelo feed.
  if (reviews && page > totalPages) {
    setPage(totalPages);
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">Feed</h1>

      {(isLoading || isPlaceholderData) && <p role="status" className="text-muted-foreground">Carregando...</p>}

      {isError && <QueryErrorNotice onRetry={() => refetch()} />}

      {reviews?.total === 0 && (
        <p className="text-muted-foreground">
          Você ainda não segue ninguém, ou quem você segue ainda não avaliou nada.
        </p>
      )}

      {reviews && reviews.items.length > 0 && (
        <div className="flex flex-col gap-4">
          {reviews.items.map((review) => (
            <ReviewCard key={review.id} review={review} isOwner={review.author.id === user?.id} showMovie />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </main>
  );
}
