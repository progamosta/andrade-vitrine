import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  reviewCount?: number;
  size?: "sm" | "md";
  showNumber?: boolean;
  className?: string;
}

export function StarRating({
  rating,
  reviewCount,
  size = "sm",
  showNumber = true,
  className,
}: StarRatingProps) {
  const clamped = Math.min(5, Math.max(0, rating));
  const filledStars = Math.round(clamped);
  const starSize = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";

  return (
    <div
      className={cn("inline-flex items-center gap-1.5", className)}
      aria-label={`Avaliação ${clamped.toFixed(1)} de 5`}
    >
      <div className="inline-flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, index) => {
          const filled = index < filledStars;
          return (
            <Star
              key={index}
              strokeWidth={1.75}
              className={cn(
                starSize,
                filled
                  ? "fill-amber-400 text-amber-400"
                  : "fill-transparent text-[#D4D4D8]"
              )}
            />
          );
        })}
      </div>

      {showNumber ? (
        <span
          className={cn(
            "font-price font-semibold text-[#09090B]",
            size === "md" ? "text-sm" : "text-xs"
          )}
        >
          {clamped.toFixed(1)}
        </span>
      ) : null}

      {typeof reviewCount === "number" && reviewCount > 0 ? (
        <span
          className={cn(
            "font-price text-[#71717A]",
            size === "md" ? "text-xs" : "text-[11px]"
          )}
        >
          ({new Intl.NumberFormat("pt-BR").format(reviewCount)})
        </span>
      ) : null}
    </div>
  );
}
