import Link from "next/link";
import { Poster } from "@/components/shared/poster";
import type { SearchResult } from "@/features/catalog/types";

export function MovieCard({ movie }: { movie: SearchResult }) {
  const year = movie.releaseDate ? movie.releaseDate.slice(0, 4) : null;

  return (
    <Link href={`/movies/${movie.mediaType}/${movie.id}`} className="group flex flex-col gap-2">
      <Poster
        src={movie.posterPath}
        title={movie.title}
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
        className="rounded-lg"
        imageClassName="transition-transform group-hover:scale-105"
      />
      <div>
        <p className="line-clamp-2 text-sm font-medium">{movie.title}</p>
        {year && <p className="text-xs text-muted-foreground">{year}</p>}
      </div>
    </Link>
  );
}
