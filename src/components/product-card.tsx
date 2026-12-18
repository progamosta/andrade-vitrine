"use client";

import * as React from "react";
import Link from "next/link";
import { ExternalLink, Play, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ProductImage } from "@/components/product-image";
import { PriceTag } from "@/components/price-tag";
import { formatPrice, getStoreCtaLabel, getStoreLabel } from "@/lib/utils";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  onCtaClick?: (product: Product) => void;
  previewMode?: boolean;
}

export function ProductCard({
  product,
  onCtaClick,
  previewMode = false,
}: ProductCardProps) {
  const imageSources = React.useMemo(() => {
    const list =
      product.images && product.images.length > 0
        ? product.images
        : product.imageUrl
        ? [product.imageUrl]
        : [];
    return list.filter(Boolean);
  }, [product.images, product.imageUrl]);

  const hasDiscount =
    typeof product.oldPrice === "number" && product.oldPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.oldPrice! - product.price) / product.oldPrice!) * 100)
    : null;

  const productHref = `/produto/${product.id}`;

  const mediaBox = (
    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white p-3 sm:p-4">
      {product.videoUrl ? (
        <span className="absolute bottom-2 right-2 z-10 inline-flex items-center gap-1 rounded-full bg-zinc-900/80 px-2 py-0.5 text-[10px] font-medium text-white">
          <Play className="h-2.5 w-2.5 fill-white" strokeWidth={1.75} />
          Vídeo
        </span>
      ) : null}

      <ProductImage
        sources={imageSources}
        alt={product.title || "Produto em oferta"}
        size="card"
        imgClassName="transition-transform duration-200 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );

  return (
    <Card className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200/70 bg-white p-3.5 transition-all duration-200 hover:border-zinc-300/90 hover:shadow-[0_6px_20px_-8px_rgba(9,9,11,0.12)] sm:p-4">
      {/* 1. Foto centralizada e nítida (abre /produto/[id] na mesma guia) */}
      {previewMode ? (
        mediaBox
      ) : (
        <Link
          href={productHref}
          className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
        >
          {mediaBox}
        </Link>
      )}

      <div className="mt-3 flex flex-1 flex-col border-t border-zinc-100 pt-3">
        {/* 2. Preço em destaque absoluto + selo % OFF */}
        <div className="mb-2">
          <div className="min-h-[1rem]">
            {hasDiscount ? (
              <span className="font-price text-xs text-zinc-400 line-through">
                {formatPrice(product.oldPrice!)}
              </span>
            ) : null}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            {product.price > 0 ? (
              <PriceTag value={product.price} size="md" />
            ) : (
              <span className="text-sm font-medium text-zinc-500">
                Consultar preço
              </span>
            )}
            {discountPercent && discountPercent > 0 ? (
              <span className="font-price inline-flex items-center rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-[#059669]">
                {discountPercent}% OFF
              </span>
            ) : null}
          </div>
        </div>

        {/* 3. Título curto (peso regular/médio para o preço reinar) */}
        {previewMode ? (
          <p className="mb-2.5 min-h-[2.5rem] text-[13px] font-normal leading-[1.38] text-zinc-800 line-clamp-2 sm:text-sm">
            {product.title || "Título do produto aparecerá aqui"}
          </p>
        ) : (
          <Link
            href={productHref}
            className="mb-2.5 block min-h-[2.5rem] text-[13px] font-normal leading-[1.38] text-zinc-800 line-clamp-2 transition-colors hover:text-[#059669] focus-visible:outline-none focus-visible:underline sm:text-sm"
          >
            {product.title || "Título do produto aparecerá aqui"}
          </Link>
        )}

        {/* 4. Avaliação compacta + Loja de origem */}
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-zinc-500">
          {typeof product.rating === "number" && product.rating > 0 ? (
            <span className="font-price inline-flex items-center gap-1">
              <span className="font-medium text-zinc-800">
                {product.rating.toFixed(1)}
              </span>
              <Star
                className="h-3 w-3 fill-amber-400 text-amber-400"
                strokeWidth={1.75}
              />
              {typeof product.reviewCount === "number" && product.reviewCount > 0 ? (
                <span className="text-[11px] text-zinc-400">
                  ({new Intl.NumberFormat("pt-BR").format(product.reviewCount)})
                </span>
              ) : null}
            </span>
          ) : (
            <span className="text-[11px] text-zinc-400">{product.category}</span>
          )}

          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-600">
            <span
              className={
                product.store === "amazon"
                  ? "h-1.5 w-1.5 rounded-full bg-amber-500"
                  : "h-1.5 w-1.5 rounded-full bg-yellow-400"
              }
            />
            {getStoreLabel(product.store)}
          </span>
        </div>

        {/* 5. CTA limpo e direto */}
        <div className="mt-auto">
          {previewMode ? (
            <div className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white sm:text-sm">
              <span>{getStoreCtaLabel(product.store)}</span>
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
            </div>
          ) : (
            <a
              href={product.affiliateUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => onCtaClick?.(product)}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2 sm:text-sm"
            >
              <span>{getStoreCtaLabel(product.store)}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            </a>
          )}
        </div>
      </div>
    </Card>
  );
}
