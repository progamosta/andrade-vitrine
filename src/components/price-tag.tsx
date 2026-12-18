import { cn, formatPrice } from "@/lib/utils";

interface PriceTagProps {
  value: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: { main: "text-lg", cents: "text-[10px]" },
  md: { main: "text-xl sm:text-2xl", cents: "text-[11px] sm:text-xs" },
  lg: { main: "text-4xl", cents: "text-base" },
} as const;

/**
 * Preço no formato de marketplace: "R$ 249" com centavos sobrescritos menores.
 */
export function PriceTag({ value, size = "md", className }: PriceTagProps) {
  const safe = Number.isFinite(value) && value > 0 ? value : 0;
  const [intPart, cents] = safe.toFixed(2).split(".");
  const intFormatted = Number(intPart).toLocaleString("pt-BR");
  const classes = SIZE_CLASSES[size];

  return (
    <span
      className={cn(
        "font-price inline-flex items-start font-normal leading-none tracking-[-0.02em] text-zinc-900",
        classes.main,
        className
      )}
      aria-label={formatPrice(safe)}
    >
      <span aria-hidden="true">R$&nbsp;{intFormatted}</span>
      <span
        aria-hidden="true"
        className={cn("ml-0.5 mt-[0.12em] leading-none", classes.cents)}
      >
        {cents}
      </span>
    </span>
  );
}
