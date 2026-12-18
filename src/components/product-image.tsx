"use client";

import * as React from "react";
import { Package } from "lucide-react";
import { cn, toHighResImageUrl, type ImageSize } from "@/lib/utils";

// Cache em memória de URLs já carregadas nesta sessão (evita flicker/travamento ao voltar de página)
const loadedUrlCache = new Set<string>();

interface ProductImageProps {
  sources: string[];
  alt: string;
  size?: ImageSize;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  compactPlaceholder?: boolean;
}

/**
 * Imagem de produto com:
 * - prioridade para a versão em alta resolução
 * - fallback automático para a URL original e as próximas fotos
 * - detecção segura de imagens já em cache (navegação SPA / Voltar)
 * - placeholder limpo quando nenhuma URL carrega
 * - sempre object-contain (nunca corta nem distorce o produto)
 */
export function ProductImage({
  sources,
  alt,
  size = "card",
  className,
  imgClassName,
  eager = false,
  compactPlaceholder = false,
}: ProductImageProps) {
  const candidates = React.useMemo(() => {
    const list: string[] = [];
    for (const src of sources) {
      if (!src) continue;
      const hiRes = toHighResImageUrl(src, size);
      if (!list.includes(hiRes)) list.push(hiRes);
      if (!list.includes(src)) list.push(src);
    }
    return list;
  }, [sources, size]);

  const candidatesKey = candidates.join("|");
  const prevKeyRef = React.useRef(candidatesKey);

  const [index, setIndex] = React.useState(0);
  const current = candidates[index];

  const [loaded, setLoaded] = React.useState(() =>
    Boolean(current && loadedUrlCache.has(current))
  );

  const imgRef = React.useRef<HTMLImageElement>(null);

  // Só reseta quando a lista de URLs realmente mudar (não no mount inicial)
  React.useEffect(() => {
    if (prevKeyRef.current !== candidatesKey) {
      prevKeyRef.current = candidatesKey;
      setIndex(0);
      const first = candidates[0];
      setLoaded(Boolean(first && loadedUrlCache.has(first)));
    }
  }, [candidatesKey, candidates]);

  // Garante que imagens já presentes no cache do navegador fiquem visíveis imediatamente
  React.useEffect(() => {
    if (!current) return;
    if (loadedUrlCache.has(current)) {
      setLoaded(true);
      return;
    }
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        loadedUrlCache.add(current);
        setLoaded(true);
      } else {
        setLoaded(false);
        setIndex((prev) => prev + 1);
      }
    }
  }, [current]);

  if (!current) {
    return (
      <div
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-md bg-zinc-50 text-zinc-400",
          className
        )}
        role="img"
        aria-label={`${alt} (imagem indisponível)`}
      >
        <Package
          className={compactPlaceholder ? "h-4 w-4" : "h-7 w-7"}
          strokeWidth={1.5}
        />
        {compactPlaceholder ? null : (
          <span className="text-[11px]">Imagem indisponível</span>
        )}
      </div>
    );
  }

  return (
    <div className={cn("relative h-full w-full", className)}>
      {!loaded ? (
        <div className="pointer-events-none absolute inset-0 animate-pulse rounded-md bg-zinc-100/80" />
      ) : null}
      <img
        ref={imgRef}
        key={current}
        src={current}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => {
          loadedUrlCache.add(current);
          setLoaded(true);
        }}
        onError={() => {
          loadedUrlCache.delete(current);
          setLoaded(false);
          setIndex((prev) => prev + 1);
        }}
        className={cn(
          "h-full w-full object-contain transition-opacity duration-150",
          loaded ? "opacity-100" : "opacity-0",
          imgClassName
        )}
      />
    </div>
  );
}
