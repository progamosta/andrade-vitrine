"use client";

import * as React from "react";
import { Clock, ExternalLink, ImageOff, Tag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  formatPrice,
  formatRelativeTime,
  getStoreCtaLabel,
  getStoreLabel,
} from "@/lib/utils";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  onSelect?: (product: Product) => void;
  onCtaClick?: (product: Product) => void;
  previewMode?: boolean;
}

export function ProductCard({
  product,
  onSelect,
  onCtaClick,
  previewMode = false,
}: ProductCardProps) {
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [product.imageUrl]);

  const hasDiscount =
    typeof product.oldPrice === "number" && product.oldPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.oldPrice! - product.price) / product.oldPrice!) * 100)
    : null;

  const handleOpenDetail = () => {
    if (!previewMode && onSelect) {
      onSelect(product);
    }
  };

  return (
    <Card className="group flex h-full flex-col overflow-hidden p-4 transition-all hover:border-[#D4D4D8] hover:shadow-sm">
      {/* Foto 1:1 */}
      <button
        type="button"
        onClick={handleOpenDetail}
        disabled={previewMode}
        className="relative mb-3.5 block aspect-square w-full cursor-pointer overflow-hidden rounded-lg bg-[#F4F4F5] p-4 text-left disabled:cursor-default"
      >
        <Badge className="absolute left-2.5 top-2.5 z-10">
          <Tag className="h-3 w-3 text-[#71717A]" strokeWidth={1.75} />
          {product.category}
        </Badge>

        {discountPercent && discountPercent > 0 ? (
          <Badge variant="accent" className="absolute right-2.5 top-2.5 z-10">
            -{discountPercent}%
          </Badge>
        ) : null}

        {product.imageUrl && !imgError ? (
          <img
            src={product.imageUrl}
            alt={product.title || "Produto em oferta"}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#71717A]">
            <ImageOff className="h-7 w-7" strokeWidth={1.75} />
            <span className="text-xs">Sem imagem</span>
          </div>
        )}
      </button>

      {/* Metadados: Loja + Tempo */}
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-[#71717A]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#09090B]">
          <span
            className={
              product.store === "amazon"
                ? "h-2 w-2 rounded-full bg-amber-500"
                : "h-2 w-2 rounded-full bg-yellow-400"
            }
          />
          {getStoreLabel(product.store)}
        </span>
        <span className="inline-flex items-center gap-1 truncate">
          <Clock className="h-3 w-3 shrink-0" strokeWidth={1.75} />
          {formatRelativeTime(product.updatedAt)}
        </span>
      </div>

      {/* Título com altura fixa para alinhar rodapés */}
      <button
        type="button"
        onClick={handleOpenDetail}
        disabled={previewMode}
        className="mb-4 block min-h-[2.625rem] cursor-pointer text-left text-sm font-medium leading-[1.35] text-[#09090B] line-clamp-2 hover:underline disabled:cursor-default disabled:no-underline"
      >
        {product.title || "Título do produto aparecerá aqui"}
      </button>

      {/* Rodapé: Preço + CTA único */}
      <div className="mt-auto flex flex-col gap-3 border-t border-[#F4F4F5] pt-3">
        <div className="min-h-[2.75rem]">
          {hasDiscount ? (
            <p className="font-price text-xs text-[#71717A] line-through">
              {formatPrice(product.oldPrice!)}
            </p>
          ) : (
            <p className="text-xs text-transparent select-none" aria-hidden="true">
              —
            </p>
          )}
          <p className="font-price text-xl font-bold leading-tight text-[#09090B]">
            {product.price > 0 ? formatPrice(product.price) : "R$ 0,00"}
          </p>
        </div>

        {previewMode ? (
          <div className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#059669] px-4 text-sm font-medium text-white">
            <span>{getStoreCtaLabel(product.store)}</span>
            <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
          </div>
        ) : (
          <a
            href={product.affiliateUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={() => onCtaClick?.(product)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#059669] px-4 text-sm font-medium text-white transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
          >
            <span>{getStoreCtaLabel(product.store)}</span>
            <ExternalLink className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          </a>
        )}
      </div>
    </Card>
  );
}
