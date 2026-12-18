import { MAX_REVIEWS, parseBrPrice } from "@/lib/utils";
import type { ScrapeResult, StoreType } from "@/lib/types";
import {
  cleanProductImages,
  extractAllMeta,
  extractCanonicalUrl,
  extractMeta,
  extractTitleTag,
  parseJsonLdProducts,
} from "./http";

export function scrapeGeneric(
  html: string,
  finalUrl: string,
  store?: StoreType,
  isAntiBot = false
): ScrapeResult {
  const warnings: string[] = [];
  const resolvedUrl = extractCanonicalUrl(html) || finalUrl;

  if (isAntiBot) {
    warnings.push(
      "A loja bloqueou a leitura automática (anti-bot). Preencha os campos manualmente."
    );
  }

  const ld = parseJsonLdProducts(html, MAX_REVIEWS);

  const title =
    ld.title ??
    extractMeta(html, ["og:title", "twitter:title"]) ??
    extractTitleTag(html);

  const images = cleanProductImages([
    ...ld.images,
    ...extractAllMeta(html, "og:image"),
    ...extractAllMeta(html, "og:image:secure_url"),
    ...extractAllMeta(html, "twitter:image"),
  ]);

  const metaPriceRaw = extractMeta(html, [
    "product:price:amount",
    "og:price:amount",
  ]);
  const price =
    ld.price ?? (metaPriceRaw ? parseBrPrice(metaPriceRaw) : undefined);

  const description =
    ld.description ??
    extractMeta(html, ["og:description", "twitter:description", "description"]);

  const videoUrl =
    ld.videoUrl ??
    extractMeta(html, ["og:video:secure_url", "og:video:url", "og:video"]);

  if (!isAntiBot && !title && images.length === 0) {
    warnings.push(
      "Não foi possível extrair metadados deste link. Preencha manualmente."
    );
  }

  return {
    title: title || undefined,
    imageUrl: images[0],
    images: images.length > 0 ? images : undefined,
    videoUrl: videoUrl || undefined,
    description: description || undefined,
    store,
    price,
    rating: ld.rating,
    reviewCount: ld.reviewCount,
    reviews: ld.reviews.length > 0 ? ld.reviews : undefined,
    resolvedUrl,
    warnings: warnings.length > 0 ? warnings : undefined,
    warning: warnings[0],
  };
}
