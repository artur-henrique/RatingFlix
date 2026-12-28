"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/auth-context";
import { requireToken } from "@/features/auth/require-token";
import { Pagination } from "@/components/shared/pagination";
import { QueryErrorNotice } from "@/components/shared/query-error-notice";
import type { MediaType } from "@/features/catalog/types";
import { getTotalPages } from "@/lib/pagination";
import { getMovieReviews, getMyReview } from "./api";
import { ReviewCard } from "./review-card";
import { ReviewForm } from "./review-form";
import { keepPreviousPage, reviewKeys } from "./review-queries";

interface ReviewsSectionProps {
  tmdbId: string;
  mediaType: MediaType;
}

export function ReviewsSection({ tmdbId, mediaType }: ReviewsSectionProps) {
  const { user, status, token } = useAuth();
  const [page, setPage] = useState(1);

  const listKey = reviewKeys.moviePage(tmdbId, mediaType, user?.id, page);

  const listQuery = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousPage(listKey),
    queryFn: () => getMovieReviews(tmdbId, mediaType, page, token),
    enabled: status !== "loading",
  });

  const reviews = listQuery.data?.reviews;
  const totalPages = reviews ? getTotalPages(reviews) : 1;

  // Excluir a única crítica da última página faz essa página deixar de existir.
  if (reviews && page > totalPages) {
    setPage(totalPages);
  }

  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold">Críticas</h2>

      {status === "authenticated" && <MyReview tmdbId={tmdbId} mediaType={mediaType} />}

      {status === "unauthenticated" && (
        <p className="text-sm text-muted-foreground">
          <Link href="/login" className="underline underline-offset-4">
            Entre
          </Link>{" "}
          para avaliar este título.
        </p>
      )}

      {(listQuery.isPending || listQuery.isPlaceholderData) && (
        <p role="status" className="text-muted-foreground">
          Carregando críticas...
        </p>
      )}

      {listQuery.isError && <QueryErrorNotice onRetry={() => listQuery.refetch()} />}

      {reviews?.total === 0 && (
        <p className="text-muted-foreground">Ainda não há críticas para este título.</p>
      )}

      {reviews && reviews.items.length > 0 && (
        <div className="flex flex-col gap-4">
          {reviews.items.map((review) => (
            <ReviewCard key={review.id} review={review} isOwner={review.author.id === user?.id} />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </section>
  );
}

function MyReview({ tmdbId, mediaType }: ReviewsSectionProps) {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();
  const myReviewKey = reviewKeys.mine(tmdbId, mediaType, user?.id);

  const query = useQuery({
    queryKey: myReviewKey,
    queryFn: () => getMyReview(tmdbId, mediaType, requireToken(token)),
  });

  // O formulário espera esta promessa: até os dados novos chegarem, os botões
  // continuam fechados e um segundo clique não repete a ação.
  function refreshReviews() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: myReviewKey }),
      queryClient.invalidateQueries({ queryKey: reviewKeys.movie(tmdbId, mediaType) }),
    ]);
  }

  // O formulário só aparece quando já sabemos se existe uma crítica: antes
  // disso, ele seria trocado no meio da digitação e o texto se perderia.
  if (query.isPending) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Carregando sua crítica...
      </p>
    );
  }

  if (query.isError) {
    return <QueryErrorNotice onRetry={() => query.refetch()} />;
  }

  const { review } = query.data;

  return (
    <ReviewForm
      key={review?.id ?? "new"}
      tmdbId={tmdbId}
      mediaType={mediaType}
      existingReview={review}
      onSaved={refreshReviews}
    />
  );
}
