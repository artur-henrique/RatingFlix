import { useId } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const STARS = [1, 2, 3, 4, 5];

interface StarRatingProps {
  value: number;
  size?: number;
}

interface StarRatingInputProps extends StarRatingProps {
  onChange: (value: number) => void;
  errorId?: string;
}

function StarIcon({ filled, size }: { filled: boolean; size: number }) {
  return (
    <Star
      aria-hidden
      size={size}
      className={cn(
        filled ? "fill-[url(#star-gold-gradient)] text-amber-600" : "fill-transparent text-muted-foreground"
      )}
    />
  );
}

export function StarRating({ value, size = 20 }: StarRatingProps) {
  return (
    <div role="img" aria-label={`Nota ${value} de 5`} className="flex items-center gap-1">
      {STARS.map((star) => (
        <StarIcon key={star} filled={star <= value} size={size} />
      ))}
    </div>
  );
}

// Botões de rádio nativos: o leitor de tela anuncia a nota escolhida e as
// setas do teclado funcionam sem código nosso.
export function StarRatingInput({ value, onChange, size = 20, errorId }: StarRatingInputProps) {
  const name = useId();

  return (
    <fieldset aria-describedby={errorId} className="flex items-center gap-1">
      <legend className="sr-only">Nota</legend>
      {STARS.map((star) => (
        <label
          key={star}
          className="relative cursor-pointer rounded-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
        >
          <input
            type="radio"
            name={name}
            value={star}
            checked={star === value}
            onChange={() => onChange(star)}
            aria-label={`${star} estrela${star > 1 ? "s" : ""}`}
            className="sr-only"
          />
          <StarIcon filled={star <= value} size={size} />
        </label>
      ))}
    </fieldset>
  );
}
