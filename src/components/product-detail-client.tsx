"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Play,
  Search,
  Send,
  ShieldCheck,
  Star,
  Tag,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StarRating } from "@/components/star-rating";
import { ProductCard } from "@/components/product-card";
import { ProductImage } from "@/components/product-image";
import { PriceTag } from "@/components/price-tag";
import { SITE_CONFIG } from "@/lib/config";
import { productStorage } from "@/lib/storage";
import {
  MAX_REVIEWS,
  cn,
  formatPrice,
  formatRelativeTime,
  getStoreLabel,
} from "@/lib/utils";
import type { Product } from "@/lib/types";

type MediaItem =
  | { type: "image"; url: string }
  | { type: "video"; url: string };

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace("/", "").trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith("/embed/")) return url;
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function isDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

interface ProductDetailClientProps {
  productId: string;
}

export function ProductDetailClient({ productId }: ProductDetailClientProps) {
  const router = useRouter();
  const { data: session } = useSession();

  const [product, setProduct] = React.useState<Product | null>(null);
  const [related, setRelated] = React.useState<Product[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  const [activeIndex, setActiveIndex] = React.useState(0);
  const [copied, setCopied] = React.useState(false);
  const [lightboxPhoto, setLightboxPhoto] = React.useState<string | null>(null);
  const [headerSearch, setHeaderSearch] = React.useState("");

  // Estado do formulário de avaliação/comentário
  const [reviewRating, setReviewRating] = React.useState(5);
  const [reviewComment, setReviewComment] = React.useState("");
  const [reviewPhotos, setReviewPhotos] = React.useState("");
  const [submittingReview, setSubmittingReview] = React.useState(false);
  const [reviewFeedback, setReviewFeedback] = React.useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    const updateRelated = (target: Product | null, pool: Product[]) => {
      if (!target) {
        setRelated([]);
        return;
      }
      const othersPool = pool.filter((item) => item.id !== target.id);
      const sameCategory = othersPool.filter(
        (item) => item.category === target.category
      );
      const others = othersPool.filter(
        (item) => item.category !== target.category
      );
      setRelated([...sameCategory, ...others].slice(0, 4));
    };

    const foundLocal = productStorage.getById(productId);
    setProduct(foundLocal);
    setActiveIndex(0);
    setCopied(false);
    setLightboxPhoto(null);
    setReviewFeedback(null);
    updateRelated(foundLocal, productStorage.getActive());
    setHydrated(true);

    let cancelled = false;
    void Promise.all([
      productStorage.fetchById(productId),
      productStorage.syncActive(),
    ]).then(([freshProduct, freshActive]) => {
      if (cancelled) return;
      if (freshProduct) {
        setProduct(freshProduct);
        updateRelated(freshProduct, freshActive);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [productId]);

  const mediaItems: MediaItem[] = React.useMemo(() => {
    if (!product) return [];
    const urls =
      product.images && product.images.length > 0
        ? product.images
        : product.imageUrl
        ? [product.imageUrl]
        : [];
    const items: MediaItem[] = urls.map((url) => ({ type: "image", url }));
    if (product.videoUrl) {
      items.push({ type: "video", url: product.videoUrl });
    }
    return items;
  }, [product]);

  const activeMedia = mediaItems[activeIndex] ?? null;
  const displayedReviews = React.useMemo(
    () => (product?.reviews ?? []).slice(0, MAX_REVIEWS),
    [product?.reviews]
  );

  const handleCopyLink = async () => {
    if (!product) return;
    try {
      await navigator.clipboard.writeText(product.affiliateUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCtaClick = (target: Product) => {
    productStorage.incrementClick(target.id);
  };

  const goPrev = () => {
    if (mediaItems.length <= 1) return;
    setActiveIndex((prev) => (prev === 0 ? mediaItems.length - 1 : prev - 1));
  };

  const goNext = () => {
    if (mediaItems.length <= 1) return;
    setActiveIndex((prev) => (prev === mediaItems.length - 1 ? 0 : prev + 1));
  };

  const buyCtaLabel = product
    ? product.store === "amazon"
      ? "Comprar na Amazon"
      : "Comprar no Mercado Livre"
    : "Comprar";

  const handleHeaderSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = headerSearch.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}` : "/");
  };

  const handleSubmitReview = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!product) return;
    setReviewFeedback(null);

    if (reviewComment.trim().length < 3) {
      setReviewFeedback({
        type: "error",
        text: "Escreva um comentário com pelo menos 3 caracteres.",
      });
      return;
    }

    setSubmittingReview(true);
    const photos = reviewPhotos
      .split(/[\s,]+/)
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\//i.test(u))
      .slice(0, 4);

    const res = await productStorage.addReview(product.id, {
      rating: reviewRating,
      comment: reviewComment.trim(),
      photos: photos.length > 0 ? photos : undefined,
    });

    setSubmittingReview(false);

    if (res.error || !res.product) {
      setReviewFeedback({
        type: "error",
        text: res.error || "Não foi possível publicar sua avaliação.",
      });
      return;
    }

    setProduct(res.product);
    setReviewComment("");
    setReviewPhotos("");
    setReviewRating(5);
    setReviewFeedback({
      type: "success",
      text: "Avaliação publicada com sucesso!",
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F5]">
      <header className="sticky top-0 z-30 h-16 border-b border-zinc-200/80 bg-white">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 font-price text-xl font-bold tracking-[-0.03em] text-zinc-900"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#059669] text-sm font-bold text-white">
                A
              </span>
              <span>{SITE_CONFIG.brandName}</span>
            </Link>

            <span className="hidden h-5 w-px bg-zinc-200 md:inline-block" />

            <Link
              href="/"
              className="hidden items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 md:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Ofertas
            </Link>
          </div>

          <form
            onSubmit={handleHeaderSearch}
            className="relative mx-auto w-full max-w-md"
          >
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              strokeWidth={1.75}
            />
            <Input
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Buscar outro produto..."
              aria-label="Buscar na vitrine"
              className="h-9 rounded-lg border-zinc-200 bg-zinc-100/80 pl-9 pr-3 text-xs focus-visible:bg-white sm:text-sm"
            />
          </form>

          <a
            href={SITE_CONFIG.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white px-3 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
          >
            <Send className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.75} />
            <span className="hidden sm:inline">Grupo no Telegram</span>
            <span className="sm:hidden">Telegram</span>
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {!hydrated ? (
          <Card className="border-zinc-200/70 p-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <Skeleton className="aspect-square w-full" />
              </div>
              <div className="space-y-4 lg:col-span-5">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-12 w-2/3" />
                <Skeleton className="h-12 w-full" />
              </div>
            </div>
          </Card>
        ) : !product ? (
          <Card className="flex flex-col items-center justify-center border-zinc-200/70 px-6 py-16 text-center">
            <p className="text-base font-semibold text-zinc-900">
              Oferta não encontrada
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Este produto pode ter sido removido ou o link está incorreto.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[#059669] px-4 text-sm font-medium text-white hover:bg-[#047857]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              Voltar para a vitrine
            </Link>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Breadcrumb */}
            <nav
              aria-label="Navegação estrutural"
              className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500"
            >
              <Link href="/" className="hover:text-zinc-900 hover:underline">
                Início
              </Link>
              <span>/</span>
              <span className="text-zinc-800">{product.category}</span>
              <span>/</span>
              <span className="max-w-md truncate text-zinc-500">
                {product.title}
              </span>
            </nav>

            {/* Bloco principal estilo Mercado Livre: Galeria (esq) + Buy Box (dir) */}
            <Card className="border-zinc-200/70 p-4 sm:p-6 lg:p-8">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* ESQUERDA: Galeria */}
                <div className="lg:col-span-7">
                  <div className="flex flex-col-reverse gap-3 sm:flex-row">
                    {mediaItems.length > 1 ? (
                      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:w-20 sm:shrink-0 sm:flex-col sm:overflow-y-auto sm:pb-0">
                        {mediaItems.map((media, idx) => {
                          const isSelected = idx === activeIndex;
                          return (
                            <button
                              key={`${media.type}-${idx}`}
                              type="button"
                              onClick={() => setActiveIndex(idx)}
                              aria-label={
                                media.type === "video"
                                  ? "Ver vídeo do produto"
                                  : `Ver foto ${idx + 1}`
                              }
                              className={cn(
                                "relative aspect-square w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-white p-1.5 transition-all sm:w-[74px]",
                                isSelected
                                  ? "border-[#059669] ring-2 ring-[#059669]/20"
                                  : "border-zinc-200/80 hover:border-zinc-400"
                              )}
                            >
                              {media.type === "video" ? (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-zinc-900">
                                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-white">
                                    <Play
                                      className="h-3.5 w-3.5 fill-white"
                                      strokeWidth={1.75}
                                    />
                                  </span>
                                  <span className="text-[10px] font-medium">
                                    Vídeo
                                  </span>
                                </div>
                              ) : (
                                <ProductImage
                                  sources={[media.url]}
                                  alt={`${product.title} - foto ${idx + 1}`}
                                  size="thumb"
                                  compactPlaceholder
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}

                    {/* Visualizador principal em alta resolução (object-contain) */}
                    <div className="relative flex aspect-square w-full flex-1 items-center justify-center overflow-hidden rounded-xl border border-zinc-100 bg-white p-4 sm:p-8">
                      {mediaItems.length > 1 ? (
                        <span className="font-price absolute left-3 top-3 z-10 rounded-full border border-zinc-200/80 bg-white/95 px-2.5 py-0.5 text-[11px] font-medium text-zinc-500">
                          {activeIndex + 1} / {mediaItems.length}
                        </span>
                      ) : null}

                      {activeMedia?.type === "video" ? (
                        (() => {
                          const ytEmbed = getYouTubeEmbedUrl(activeMedia.url);
                          if (ytEmbed) {
                            return (
                              <iframe
                                src={ytEmbed}
                                title={`Vídeo de ${product.title}`}
                                className="h-full w-full rounded-lg"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            );
                          }
                          if (isDirectVideoFile(activeMedia.url)) {
                            return (
                              <video
                                src={activeMedia.url}
                                controls
                                playsInline
                                className="max-h-full max-w-full rounded-lg"
                              />
                            );
                          }
                          return (
                            <div className="flex flex-col items-center gap-3 text-center">
                              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900 text-white">
                                <Play
                                  className="h-5 w-5 fill-white"
                                  strokeWidth={1.75}
                                />
                              </div>
                              <p className="text-xs text-zinc-500">
                                Vídeo hospedado na loja parceira
                              </p>
                              <a
                                href={activeMedia.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
                              >
                                Assistir vídeo
                                <ExternalLink
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.75}
                                />
                              </a>
                            </div>
                          );
                        })()
                      ) : (
                        <ProductImage
                          sources={
                            activeMedia?.type === "image"
                              ? [activeMedia.url]
                              : []
                          }
                          alt={product.title}
                          size="full"
                          eager
                        />
                      )}

                      {mediaItems.length > 1 ? (
                        <>
                          <button
                            type="button"
                            onClick={goPrev}
                            aria-label="Mídia anterior"
                            className="absolute left-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full border border-zinc-200 bg-white/95 p-2 text-zinc-900 shadow-sm transition-colors hover:bg-white"
                          >
                            <ChevronLeft
                              className="h-4 w-4"
                              strokeWidth={1.75}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={goNext}
                            aria-label="Próxima mídia"
                            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full border border-zinc-200 bg-white/95 p-2 text-zinc-900 shadow-sm transition-colors hover:bg-white"
                          >
                            <ChevronRight
                              className="h-4 w-4"
                              strokeWidth={1.75}
                            />
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* DIREITA: Buy Box limpa e direta */}
                <div className="flex flex-col justify-between gap-6 lg:col-span-5">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 font-semibold text-zinc-900">
                        <span
                          className={
                            product.store === "amazon"
                              ? "h-2 w-2 rounded-full bg-amber-500"
                              : "h-2 w-2 rounded-full bg-yellow-400"
                          }
                        />
                        {getStoreLabel(product.store)}
                      </span>
                      <Badge variant="neutral">
                        <Tag className="h-3 w-3" strokeWidth={1.75} />
                        {product.category}
                      </Badge>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" strokeWidth={1.75} />
                        {formatRelativeTime(product.updatedAt)}
                      </span>
                    </div>

                    <h1 className="text-xl font-semibold leading-snug tracking-[-0.02em] text-zinc-900 sm:text-2xl">
                      {product.title}
                    </h1>

                    {typeof product.rating === "number" && product.rating > 0 ? (
                      <div className="flex items-center gap-3">
                        <StarRating
                          rating={product.rating}
                          reviewCount={product.reviewCount}
                          size="md"
                        />
                        <a
                          href="#avaliacoes"
                          className="text-xs font-medium text-[#059669] hover:underline"
                        >
                          Ver avaliações
                        </a>
                      </div>
                    ) : null}

                    {/* Preço estilo Mercado Livre */}
                    <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-4">
                      {typeof product.oldPrice === "number" &&
                      product.oldPrice > product.price ? (
                        <p className="font-price mb-1 text-sm text-zinc-400 line-through">
                          {formatPrice(product.oldPrice)}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-2.5">
                        <PriceTag value={product.price} size="lg" />
                        {typeof product.oldPrice === "number" &&
                        product.oldPrice > product.price ? (
                          <span className="font-price rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-[#059669]">
                            {Math.round(
                              ((product.oldPrice - product.price) /
                                product.oldPrice) *
                                100
                            )}
                            % OFF
                          </span>
                        ) : null}
                      </div>

                      {typeof product.oldPrice === "number" &&
                      product.oldPrice > product.price ? (
                        <p className="font-price mt-1.5 text-xs font-medium text-[#059669]">
                          Economia de{" "}
                          {formatPrice(product.oldPrice - product.price)} nesta
                          oferta
                        </p>
                      ) : null}
                    </div>

                    {product.curatorNote ? (
                      <div className="rounded-xl border border-zinc-200/70 bg-white p-3.5 text-xs leading-relaxed text-zinc-800">
                        <p className="mb-1 font-semibold text-zinc-500">
                          Por que vale a pena
                        </p>
                        <p>{product.curatorNote}</p>
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-2.5 border-t border-zinc-100 pt-4">
                    <a
                      href={product.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      onClick={() => handleCtaClick(product)}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
                    >
                      <span>{buyCtaLabel}</span>
                      <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
                    </a>

                    <Button
                      variant="outline"
                      className="h-11 w-full rounded-xl"
                      onClick={handleCopyLink}
                    >
                      {copied ? (
                        <>
                          <Check
                            className="h-4 w-4 text-[#059669]"
                            strokeWidth={1.75}
                          />
                          Link copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" strokeWidth={1.75} />
                          Copiar link da oferta
                        </>
                      )}
                    </Button>

                    <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-zinc-500">
                      <ShieldCheck
                        className="h-3.5 w-3.5 shrink-0 text-[#059669]"
                        strokeWidth={1.75}
                      />
                      <span>
                        Preço e estoque sujeitos a alteração na loja.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Descrição completa */}
            <Card className="border-zinc-200/70 p-5 sm:p-8">
              <h2 className="mb-3 text-lg font-semibold tracking-[-0.02em] text-zinc-900">
                Descrição do produto
              </h2>
              {product.description ? (
                <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-zinc-700">
                  {product.description
                    .split(/\n+/)
                    .filter(Boolean)
                    .map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500">
                  Confira todas as especificações técnicas diretamente na página
                  da loja parceira.
                </p>
              )}
            </Card>

            {/* Avaliações de compradores (até 6, com fotos clicáveis) */}
            <Card id="avaliacoes" className="scroll-mt-20 border-zinc-200/70 p-5 sm:p-8">
              <div className="mb-5 flex flex-col justify-between gap-3 border-b border-zinc-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold tracking-[-0.02em] text-zinc-900">
                    Opiniões sobre o produto
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Até {MAX_REVIEWS} avaliações destacadas de compradores.
                  </p>
                </div>

                {typeof product.rating === "number" && product.rating > 0 ? (
                  <div className="flex items-center gap-3 rounded-xl border border-zinc-200/70 bg-zinc-50 px-4 py-2.5">
                    <span className="font-price text-2xl font-bold text-zinc-900">
                      {product.rating.toFixed(1)}
                    </span>
                    <div>
                      <StarRating
                        rating={product.rating}
                        showNumber={false}
                        size="sm"
                      />
                      <p className="font-price mt-0.5 text-[11px] text-zinc-500">
                        {product.reviewCount
                          ? `${new Intl.NumberFormat("pt-BR").format(
                              product.reviewCount
                            )} avaliações`
                          : "Nota média"}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>

              {displayedReviews.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {displayedReviews.map((review, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col justify-between rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-4"
                    >
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <StarRating
                            rating={review.rating}
                            showNumber={false}
                            size="sm"
                          />
                          {review.date ? (
                            <span className="text-[11px] text-zinc-400">
                              {review.date}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-sm leading-relaxed text-zinc-800">
                          {review.comment}
                        </p>

                        {/* Fotos enviadas pelo comprador */}
                        {review.photos && review.photos.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {review.photos.map((photoUrl, pIdx) => (
                              <button
                                key={`${photoUrl}-${pIdx}`}
                                type="button"
                                onClick={() => setLightboxPhoto(photoUrl)}
                                aria-label={`Ampliar foto ${pIdx + 1} da avaliação de ${review.author}`}
                                className="h-16 w-16 cursor-pointer overflow-hidden rounded-lg border border-zinc-200 bg-white p-1 transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                              >
                                <ProductImage
                                  sources={[photoUrl]}
                                  alt={`Foto enviada por ${review.author}`}
                                  size="thumb"
                                  compactPlaceholder
                                />
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <p className="mt-3 text-xs font-medium text-zinc-500">
                        {review.author}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500">
                  Ainda não há comentários para esta oferta. Seja o primeiro a
                  avaliar abaixo ou confira na loja parceira.
                </p>
              )}

              {/* Formulário para usuário logado enviar comentário/avaliação */}
              <div className="mt-6 border-t border-zinc-100 pt-5">
                {session?.user ? (
                  <form onSubmit={handleSubmitReview} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-900">
                        Deixe sua opinião como{" "}
                        <span className="text-[#059669]">
                          {session.user.name || session.user.email}
                        </span>
                      </p>
                      <div
                        className="inline-flex items-center gap-1"
                        role="radiogroup"
                        aria-label="Sua nota"
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            aria-label={`${star} ${
                              star === 1 ? "estrela" : "estrelas"
                            }`}
                            className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                          >
                            <Star
                              strokeWidth={1.75}
                              className={cn(
                                "h-5 w-5",
                                star <= reviewRating
                                  ? "fill-amber-400 text-amber-400"
                                  : "fill-transparent text-zinc-300"
                              )}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Conte o que achou deste produto ou da oferta..."
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus-visible:border-zinc-900 focus-visible:bg-white focus-visible:outline-none"
                    />

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        value={reviewPhotos}
                        onChange={(e) => setReviewPhotos(e.target.value)}
                        placeholder="Links de fotos (opcional, separados por vírgula)"
                        className="h-9 flex-1 text-xs"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        disabled={submittingReview}
                        className="h-9 shrink-0"
                      >
                        {submittingReview ? "Enviando..." : "Publicar avaliação"}
                      </Button>
                    </div>

                    {reviewFeedback ? (
                      <p
                        className={
                          reviewFeedback.type === "error"
                            ? "text-xs font-medium text-red-600"
                            : "text-xs font-medium text-[#059669]"
                        }
                      >
                        {reviewFeedback.text}
                      </p>
                    ) : null}
                  </form>
                ) : (
                  <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-zinc-200/70 bg-zinc-50 p-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-xs font-semibold text-zinc-900">
                        Comprou ou conhece este produto?
                      </p>
                      <p className="text-xs text-zinc-500">
                        Entre com sua conta Google para publicar sua avaliação e fotos.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => signIn("google")}
                    >
                      Entrar com Google
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            {/* Outras ofertas relacionadas */}
            {related.length > 0 ? (
              <section className="pt-2">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-900">
                    Outras ofertas em destaque
                  </h2>
                  <Link
                    href="/"
                    className="text-xs font-medium text-[#059669] hover:underline"
                  >
                    Ver todas
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {related.map((item) => (
                    <ProductCard
                      key={item.id}
                      product={item}
                      onCtaClick={handleCtaClick}
                    />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </main>

      {/* Lightbox simples para fotos das avaliações */}
      <Dialog
        open={Boolean(lightboxPhoto)}
        onOpenChange={(open) => !open && setLightboxPhoto(null)}
        className="sm:max-w-xl"
      >
        {lightboxPhoto ? (
          <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-white p-4">
            <ProductImage
              sources={[lightboxPhoto]}
              alt="Foto ampliada da avaliação"
              size="full"
              eager
            />
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
