"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { FormError } from "@/components/shared/form-error";
import { useAuth } from "@/features/auth/auth-context";
import { requireToken } from "@/features/auth/require-token";
import { getErrorMessage } from "@/lib/error-messages";
import { cn } from "@/lib/utils";
import { voteOnReview } from "./api";
import { updateCachedVotes } from "./review-queries";
import type { ReviewVotes, VoteType } from "./types";

const VOTE_OPTIONS = [
  {
    type: "upvote",
    countKey: "upvotes",
    label: "Votar a favor",
    countLabel: "Votos a favor",
    Icon: ThumbsUp,
    activeClass: "text-primary hover:text-primary",
  },
  {
    type: "downvote",
    countKey: "downvotes",
    label: "Votar contra",
    countLabel: "Votos contra",
    Icon: ThumbsDown,
    activeClass: "text-destructive hover:text-destructive",
  },
] as const;

export function applyVoteResult(current: ReviewVotes, type: VoteType | null): ReviewVotes {
  const next = { ...current, myVote: type };
  if (current.myVote) next[`${current.myVote}s`] -= 1;
  if (type) next[`${type}s`] += 1;
  return next;
}

interface VoteButtonsProps {
  reviewId: string;
  votes: ReviewVotes;
  canVote: boolean;
}

// Os votos vêm sempre da query. Uma cópia em estado local ignoraria os dados
// novos ao voltar para a tela, e o clique seguinte removeria o voto.
export function VoteButtons({ reviewId, votes, canVote }: VoteButtonsProps) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (type: VoteType) => voteOnReview(reviewId, type, requireToken(token)),
    onSuccess: ({ type }) => {
      updateCachedVotes(queryClient, reviewId, (current) => applyVoteResult(current, type));
    },
  });

  if (!canVote) {
    return (
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        {VOTE_OPTIONS.map(({ type, countKey, countLabel, Icon }) => (
          <span key={type} className="flex items-center gap-1">
            <Icon size={14} aria-hidden /> <span className="sr-only">{countLabel}:</span> {votes[countKey]}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3 text-sm">
        {VOTE_OPTIONS.map(({ type, countKey, label, Icon, activeClass }) => (
          <button
            key={type}
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(type)}
            className={cn(
              "flex items-center gap-1 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
              votes.myVote === type && ["font-medium", activeClass]
            )}
            aria-pressed={votes.myVote === type}
            aria-label={`${label} (${votes[countKey]})`}
          >
            <Icon size={14} aria-hidden /> {votes[countKey]}
          </button>
        ))}
      </div>
      {mutation.isError && (
        <FormError message={getErrorMessage(mutation.error, "Não foi possível registrar seu voto.")} />
      )}
    </div>
  );
}
