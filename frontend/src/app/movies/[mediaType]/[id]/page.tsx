import { notFound } from "next/navigation";
import { Poster } from "@/components/shared/poster";
import { getMovieDetails } from "@/features/catalog/api";
import { ApiError } from "@/lib/api-client";
import { visitorHeaders } from "@/lib/visitor-headers";
import type { MediaType } from "@/features/catalog/types";
import { ReviewsSection } from "@/features/reviews/reviews-section";

// 400: o ID na URL nem tem o formato de um ID do TMDB. 404: não existe.
const INVALID_TITLE_STATUSES = [400, 404];

interface MovieDetailsPageProps {
  params: Promise<{ mediaType: string; id: string }>;
}

export default async function MovieDetailsPage({ params }: MovieDetailsPageProps) {
  const { mediaType, id } = await params;

  if (mediaType !== "movie" && mediaType !== "tv") {
    notFound();
  }

  const movie = await getMovieDetails(mediaType as MediaType, id, await visitorHeaders())
    .then((response) => response.movie)
    .catch((err) => {
      if (err instanceof ApiError && INVALID_TITLE_STATUSES.includes(err.status)) {
        notFound();
      }
      throw err;
    });

  const year = movie.releaseDate ? movie.releaseDate.slice(0, 4) : null;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 p-8">
      <div className="flex flex-col gap-6 sm:flex-row">
        <Poster
          src={movie.posterPath}
          title={movie.title}
          sizes="240px"
          className="w-full max-w-[240px] shrink-0 self-start rounded-lg"
        />
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold">{movie.title}</h1>
          <p className="text-sm text-muted-foreground">
            {year ?? "Data desconhecida"} · Nota TMDB: {movie.voteAverage.toFixed(1)}
          </p>
          <p>{movie.overview || "Sem sinopse disponível."}</p>
        </div>
      </div>

      <ReviewsSection tmdbId={movie.id} mediaType={mediaType as MediaType} />
    </main>
  );
}
