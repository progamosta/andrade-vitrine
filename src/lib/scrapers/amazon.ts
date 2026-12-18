import { MAX_REVIEWS, parseBrPrice, toHighResImageUrl } from "@/lib/utils";
import type { ProductReview, ScrapeResult } from "@/lib/types";
import {
  cleanProductImages,
  decodeHtmlEntities,
  extractAllMeta,
  extractCanonicalUrl,
  extractMeta,
  extractTitleTag,
  parseJsonLdProducts,
  stripHtmlTags,
} from "./http";

function extractAmazonImages(html: string): string[] {
  const candidates: string[] = [];

  // 1. JSON embutido da galeria Amazon ("hiRes" / "large")
  const hiResMatches = html.matchAll(/"hiRes"\s*:\s*"(https?:\/\/[^"]+)"/gi);
  for (const m of hiResMatches) {
    if (m[1]) candidates.push(m[1].replace(/\\u002F/gi, "/"));
  }

  const largeMatches = html.matchAll(/"large"\s*:\s*"(https?:\/\/[^"]+)"/gi);
  for (const m of largeMatches) {
    if (m[1]) candidates.push(m[1].replace(/\\u002F/gi, "/"));
  }

  // 2. Atributo data-old-hires na imagem principal
  const oldHires = html.matchAll(/data-old-hires=["'](https?:\/\/[^"']+)["']/gi);
  for (const m of oldHires) {
    if (m[1]) candidates.push(m[1]);
  }

  // 3. data-a-dynamic-image JSON no HTML
  const dynamicImg = html.match(/data-a-dynamic-image=["'](\{[^"']+\})["']/i);
  if (dynamicImg?.[1]) {
    try {
      const parsed = JSON.parse(decodeHtmlEntities(dynamicImg[1])) as Record<
        string,
        unknown
      >;
      candidates.push(...Object.keys(parsed));
    } catch {
      // ignora JSON malformado
    }
  }

  return candidates;
}

function extractAmazonPrices(html: string): {
  price?: number;
  oldPrice?: number;
} {
  let price: number | undefined;
  let oldPrice: number | undefined;

  // Bloco principal priceToPay / corePriceDisplay
  const priceToPayMatch = html.match(
    /priceToPay[\s\S]{0,600}?a-price-whole[^>]*>([\d.]+)<[\s\S]{0,120}?a-price-fraction[^>]*>(\d{2})</i
  );
  if (priceToPayMatch?.[1]) {
    price = parseBrPrice(`${priceToPayMatch[1]},${priceToPayMatch[2] ?? "00"}`);
  }

  if (!price) {
    const genericOffscreen = html.match(
      /corePriceDisplay[\s\S]{0,500}?a-offscreen[^>]*>\s*R\$\s*([\d.,]+)/i
    );
    if (genericOffscreen?.[1]) {
      price = parseBrPrice(genericOffscreen[1]);
    }
  }

  if (!price) {
    const wholeFraction = html.match(
      /a-price-whole[^>]*>([\d.]+)<[\s\S]{0,100}?a-price-fraction[^>]*>(\d{2})</i
    );
    if (wholeFraction?.[1]) {
      price = parseBrPrice(`${wholeFraction[1]},${wholeFraction[2] ?? "00"}`);
    }
  }

  // Preço antigo (basisPrice / "De: R$ ...")
  const basisMatch = html.match(
    /basisPrice[\s\S]{0,400}?a-offscreen[^>]*>\s*R\$\s*([\d.,]+)/i
  );
  if (basisMatch?.[1]) {
    oldPrice = parseBrPrice(basisMatch[1]);
  }

  if (oldPrice && price && oldPrice <= price) {
    oldPrice = undefined;
  }

  return { price, oldPrice };
}

function extractAmazonDescription(html: string): string | undefined {
  // Feature bullets ("Sobre este item")
  const bulletsBlock = html.match(
    /id=["']feature-bullets["'][\s\S]*?<ul[^>]*>([\s\S]*?)<\/ul>/i
  );
  if (bulletsBlock?.[1]) {
    const items = Array.from(
      bulletsBlock[1].matchAll(/<span[^>]*class=["'][^"']*a-list-item[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi)
    )
      .map((m) => stripHtmlTags(m[1]))
      .filter((t) => t.length > 8 && !/ver mais|clique aqui/i.test(t));

    if (items.length > 0) {
      return items.map((line) => `• ${line}`).join("\n");
    }
  }

  const descBlock = html.match(
    /id=["']productDescription["'][^>]*>([\s\S]*?)<\/div>/i
  );
  if (descBlock?.[1]) {
    const clean = stripHtmlTags(descBlock[1]);
    if (clean.length > 20) return clean;
  }

  return undefined;
}

function extractAmazonRating(html: string): {
  rating?: number;
  reviewCount?: number;
} {
  let rating: number | undefined;
  let reviewCount: number | undefined;

  const ratingMatch = html.match(
    /(\d[.,]\d)\s+de\s+5\s+estrelas|(\d[.,]\d)\s+out\s+of\s+5\s+stars/i
  );
  const rawRating = ratingMatch?.[1] ?? ratingMatch?.[2];
  if (rawRating) {
    const parsed = Number.parseFloat(rawRating.replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 5) {
      rating = Number(parsed.toFixed(1));
    }
  }

  const countMatch = html.match(
    /id=["']acrCustomerReviewText["'][^>]*>\s*([\d.,]+)\s+avalia/i
  );
  if (countMatch?.[1]) {
    const n = Number.parseInt(countMatch[1].replace(/[.,]/g, ""), 10);
    if (Number.isFinite(n) && n > 0) reviewCount = n;
  }

  return { rating, reviewCount };
}

function extractAmazonReviews(html: string): ProductReview[] {
  const reviews: ProductReview[] = [];
  const blocks = html.split(/data-hook=["']review["']/i).slice(1, 14);

  for (const block of blocks) {
    const authorMatch = block.match(
      /class=["'][^"']*a-profile-name[^"']*["'][^>]*>([^<]+)</i
    );
    const author = authorMatch?.[1]
      ? decodeHtmlEntities(authorMatch[1])
      : "Cliente Amazon";

    const starMatch = block.match(
      /(\d[.,]\d)\s+de\s+5\s+estrelas|(\d[.,]\d)\s+out\s+of\s+5/i
    );
    const rawStar = starMatch?.[1] ?? starMatch?.[2];
    const rating = rawStar
      ? Math.min(5, Math.max(1, Math.round(Number.parseFloat(rawStar.replace(",", ".")))))
      : 5;

    const bodyMatch = block.match(
      /data-hook=["']review-body["'][^>]*>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/i
    );
    const comment = bodyMatch?.[1] ? stripHtmlTags(bodyMatch[1]) : "";
    if (comment.length < 4) continue;

    const dateMatch = block.match(
      /data-hook=["']review-date["'][^>]*>([^<]+)</i
    );
    const date = dateMatch?.[1] ? decodeHtmlEntities(dateMatch[1]) : undefined;

    const photos = Array.from(
      block.matchAll(
        /data-hook=["']review-image-tile["'][^>]*src=["'](https?:\/\/[^"']+)["']/gi
      )
    )
      .map((m) => toHighResImageUrl(m[1], "full"))
      .slice(0, 4);

    reviews.push({
      author,
      rating,
      comment,
      date,
      photos: photos.length > 0 ? photos : undefined,
    });
  }

  // Prioriza avaliações que possuem fotos, mantendo no máximo 6
  return reviews
    .sort((a, b) => (b.photos?.length ?? 0) - (a.photos?.length ?? 0))
    .slice(0, MAX_REVIEWS);
}

export function scrapeAmazon(
  html: string,
  finalUrl: string,
  isAntiBot: boolean
): ScrapeResult {
  const warnings: string[] = [];
  const resolvedUrl = extractCanonicalUrl(html) || finalUrl;

  if (isAntiBot) {
    warnings.push(
      "Amazon exibiu desafio anti-bot (CAPTCHA/503) para requisição de servidor. Preencha manualmente os campos faltantes."
    );
  }

  const ld = parseJsonLdProducts(html, MAX_REVIEWS);

  const titleMatch = html.match(/id=["']productTitle["'][^>]*>([\s\S]*?)<\/span>/i);
  const rawTitle =
    (titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : undefined) ??
    ld.title ??
    extractMeta(html, ["og:title", "twitter:title"]) ??
    extractTitleTag(html);

  const title = rawTitle
    ?.replace(/\s*[:|-]\s*Amazon\.com\.br.*$/i, "")
    .replace(/^Amazon\.com\.br\s*[:|-]\s*/i, "")
    .trim();

  const images = cleanProductImages([
    ...extractAmazonImages(html),
    ...ld.images,
    ...extractAllMeta(html, "og:image"),
    ...extractAllMeta(html, "twitter:image"),
  ]);

  const { price: htmlPrice, oldPrice: htmlOldPrice } = extractAmazonPrices(html);
  const metaPriceRaw = extractMeta(html, [
    "product:price:amount",
    "og:price:amount",
  ]);
  const price =
    htmlPrice ??
    ld.price ??
    (metaPriceRaw ? parseBrPrice(metaPriceRaw) : undefined);

  const description =
    extractAmazonDescription(html) ??
    ld.description ??
    extractMeta(html, ["og:description", "description"]);

  const htmlRating = extractAmazonRating(html);
  const rating = ld.rating ?? htmlRating.rating;
  const reviewCount = ld.reviewCount ?? htmlRating.reviewCount;

  const htmlReviews = extractAmazonReviews(html);
  const reviews = (htmlReviews.length > 0 ? htmlReviews : ld.reviews).slice(
    0,
    MAX_REVIEWS
  );

  const videoUrl =
    ld.videoUrl ??
    extractMeta(html, ["og:video:secure_url", "og:video:url", "og:video"]);

  if (!isAntiBot) {
    const missing: string[] = [];
    if (!title) missing.push("título");
    if (images.length === 0) missing.push("fotos");
    if (!price) missing.push("preço");
    if (reviews.length === 0) missing.push("comentários");
    if (missing.length > 0) {
      warnings.push(
        `Amazon retornou dados parciais (faltou: ${missing.join(", ")}). Complete manualmente se desejar.`
      );
    }
  }

  return {
    title: title || undefined,
    imageUrl: images[0],
    images: images.length > 0 ? images : undefined,
    videoUrl: videoUrl || undefined,
    description: description || undefined,
    store: "amazon",
    price,
    oldPrice: htmlOldPrice,
    rating,
    reviewCount,
    reviews: reviews.length > 0 ? reviews : undefined,
    resolvedUrl,
    warnings: warnings.length > 0 ? warnings : undefined,
    warning: warnings[0],
  };
}
