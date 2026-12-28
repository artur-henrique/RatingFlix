"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/auth-context";
import { requireToken } from "@/features/auth/require-token";
import { getErrorMessage } from "@/lib/error-messages";
import { FormError } from "@/components/shared/form-error";
import { StarRatingInput } from "@/components/shared/star-rating";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MediaType } from "@/features/catalog/types";
import { createReview, deleteReview, updateReview } from "./api";

const reviewSchema = z.object({
  rating: z.number().min(1, "Escolha uma nota de 1 a 5.").max(5),
  content: z.string().max(2000, "No máximo 2000 caracteres.").optional(),
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

// Estrutural, não amarrado a Review nem ReviewWithAuthor: o formulário só
// precisa dos três campos abaixo, e ambos os tipos os satisfazem.
interface ExistingReview {
  id: string;
  rating: number;
  content: string | null;
}

interface ReviewFormProps {
  tmdbId: string;
  mediaType: MediaType;
  existingReview: ExistingReview | null;
  onSaved: () => Promise<unknown>;
}

export function ReviewForm({ tmdbId, mediaType, existingReview, onSaved }: ReviewFormProps) {
  const { token } = useAuth();

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: existingReview?.rating ?? 0,
      content: existingReview?.content ?? "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: ReviewFormValues) => {
      const validToken = requireToken(token);
      const content = values.content?.trim() || undefined;
      if (existingReview) {
        return updateReview(existingReview.id, { rating: values.rating, content }, validToken);
      }
      return createReview({ tmdbId, mediaType, rating: values.rating, content }, validToken);
    },
    onSuccess: onSaved,
  });

  const deleteMutation = useMutation({
    mutationFn: async (reviewId: string) => deleteReview(reviewId, requireToken(token)),
    onSuccess: onSaved,
  });

  return (
    <form
      onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <p className="text-sm font-medium">
        {existingReview ? "Sua crítica" : "Avaliar este título"}
      </p>

      <Controller
        control={control}
        name="rating"
        render={({ field }) => (
          <StarRatingInput
            value={field.value}
            onChange={field.onChange}
            size={24}
            errorId={errors.rating ? "review-rating-error" : undefined}
          />
        )}
      />
      <FormError id="review-rating-error" message={errors.rating?.message} />

      <Label htmlFor="review-content" className="sr-only">
        Sua crítica (opcional)
      </Label>
      <Textarea
        id="review-content"
        placeholder="Escreva sua crítica (opcional)"
        rows={3}
        aria-invalid={!!errors.content}
        aria-describedby={errors.content ? "review-content-error" : undefined}
        {...register("content")}
      />
      <FormError id="review-content-error" message={errors.content?.message} />

      {saveMutation.isError && (
        <FormError message={getErrorMessage(saveMutation.error, "Não foi possível salvar sua crítica.")} />
      )}
      {deleteMutation.isError && (
        <FormError message={getErrorMessage(deleteMutation.error, "Não foi possível excluir sua crítica.")} />
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting || saveMutation.isPending}>
          {existingReview ? "Atualizar crítica" : "Publicar crítica"}
        </Button>
        {existingReview && (
          <Button
            type="button"
            variant="outline"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(existingReview.id)}
          >
            Excluir
          </Button>
        )}
      </div>
    </form>
  );
}
