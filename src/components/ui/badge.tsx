import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "neutral" | "accent";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "border-[#E4E4E7] bg-white/95 text-[#09090B]",
  neutral: "border-[#E4E4E7] bg-[#F4F4F5] text-[#71717A]",
  accent: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
