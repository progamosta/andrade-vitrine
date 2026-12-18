"use client";

import * as React from "react";
import { Check, Clock, Copy, ExternalLink, ImageOff, Tag } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatPrice,
  formatRelativeTime,
  getStoreLabel,
} from "@/lib/utils";
import type { Product } from "@/lib/types";

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onCtaClick?: (product: Product) => void;
}

export function ProductModal({
  product,
  onClose,
  onCtaClick,
}: ProductModalProps) {
  const [copied, setCopied] = React.useState(false);
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setCopied(false);
    setImgError(false);
  }, [product?.id]);

  if (!product) return null;

  const hasDiscount =
    typeof product.oldPrice === "number" && product.oldPrice > product.price;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(product.affiliateUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open={Boolean(product)} onOpenChange={(open) => !open && onClose()}>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
        {/* Coluna 1: Foto ampliada */}
        <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-[#F4F4F5] p-6">
          <Badge className="absolute left-3 top-3">
            <Tag className="h-3 w-3 text-[#71717A]" strokeWidth={1.75} />
            {product.category}
          </Badge>

          {product.imageUrl && !imgError ? (
            <img
              src={product.imageUrl}
              alt={product.title}
              onError={() => setImgError(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-[#71717A]">
              <ImageOff className="h-8 w-8" strokeWidth={1.75} />
              <span className="text-xs">Imagem indisponível</span>
            </div>
          )}
        </div>

        {/* Coluna 2: Informações e CTAs */}
        <div className="flex flex-col justify-between gap-4 pr-2">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[#71717A]">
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
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" strokeWidth={1.75} />
                {formatRelativeTime(product.updatedAt)}
              </span>
            </div>

            <h2 className="text-lg font-semibold leading-snug text-[#09090B]">
              {product.title}
            </h2>

            <div className="mt-4">
              {hasDiscount ? (
                <p className="font-price text-sm text-[#71717A] line-through">
                  {formatPrice(product.oldPrice!)}
                </p>
              ) : null}
              <p className="font-price text-2xl font-bold text-[#09090B]">
                {formatPrice(product.price)}
              </p>
            </div>

            {product.curatorNote ? (
              <div className="mt-4 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3 text-xs leading-relaxed text-[#09090B]">
                <span className="mb-1 block font-semibold text-[#71717A]">
                  Nota da curadoria
                </span>
                {product.curatorNote}
              </div>
            ) : null}
          </div>

          <div className="space-y-2.5 pt-2">
            <a
              href={product.affiliateUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => onCtaClick?.(product)}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#059669] px-4 text-sm font-medium text-white transition-colors hover:bg-[#047857]"
            >
              <span>Ir para a loja</span>
              <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
            </a>

            <Button
              variant="outline"
              className="h-10 w-full"
              onClick={handleCopy}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#059669]" strokeWidth={1.75} />
                  Link copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={1.75} />
                  Copiar link
                </>
              )}
            </Button>

            <p className="text-center text-[11px] leading-snug text-[#71717A]">
              Preço e estoque sujeitos a alteração na loja.
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
