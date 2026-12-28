import Image from "next/image";
import { cn } from "@/lib/utils";

interface PosterProps {
  src: string | null;
  title: string;
  sizes: string;
  className?: string;
  imageClassName?: string;
}

export function Poster({ src, title, sizes, className, imageClassName }: PosterProps) {
  return (
    <div className={cn("relative aspect-2/3 overflow-hidden rounded bg-muted text-xs", className)}>
      {src ? (
        <Image src={src} alt={title} fill sizes={sizes} className={cn("object-cover", imageClassName)} />
      ) : (
        <div className="flex h-full items-center justify-center p-1 text-center text-muted-foreground">
          Sem imagem
        </div>
      )}
    </div>
  );
}
