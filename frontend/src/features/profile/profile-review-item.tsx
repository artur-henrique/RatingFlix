import Link from "next/link";
import { Poster } from "@/components/shared/poster";
import { StarRating } from "@/components/shared/star-rating";
import type { Review } from "@/features/reviews/types";

interface ProfileReviewItemProps {
  review: Review;
}

export function ProfileReviewItem({ review }: ProfileReviewItemProps) {
  const title = review.movieTitle ?? "Título indisponível";

  return (
    <Link
      href={`/movies/${review.mediaType}/${review.tmdbId}`}
      className="flex gap-4 rounded-lg border p-4 hover:bg-muted/50"
    >
      <Poster src={review.moviePosterPath} title={title} sizes="64px" className="w-16 shrink-0 text-[10px]" />
      <div className="flex flex-col gap-1">
        <p className="font-medium">{title}</p>
        <StarRating value={review.rating} size={16} />
        {review.content && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{review.content}</p>
        )}
      </div>
    </Link>
  );
}
