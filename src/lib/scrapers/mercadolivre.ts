import { MAX_REVIEWS, parseBrPrice, toHighResImageUrl } from "@/lib/utils";
import type { ProductReview, ScrapeResult } from "@/lib/types";
import {
  BROWSER_HEADERS,
  cleanProductImages,
  decodeHtmlEntities,
  extractAllMeta,
  extractCanonicalUrl,
  extractMeta,
  extractTitleTag,
  parseJsonLdProducts,
  stripHtmlTags,
} from "./http";

function extractMeliItemId(url: string, html: string): string | undefined {
  const fromUrl = url.match(/MLB-?(\d{6,14})/i);
  if (fromUrl?.[1]) return `MLB${fromUrl[1]}`;

  const canonical = extractCanonicalUrl(html);
  const fromCanonical = canonical?.match(/MLB-?(\d{6,14})/i);
  if (fromCanonical?.[1]) return `MLB${fromCanonical[1]}`;

  const fromHtml = html.match(/"item_id"\s*:\s*"(MLB\d{6,14})"/i);
  return fromHtml?.[1];
}

async function fetchMeliPublicApi(itemId: string): Promise<{
  title?: string;
  price?: number;
  oldPrice?: number;
  images: string[];
  description?: string;
}> {
  const out: {
    title?: string;
    price?: number;
    oldPrice?: number;
    images: string[];
    description?: string;
  } = { images: [] };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const [itemRes, descRes] = await Promise.all([
      fetch(`https://api.mercadolibre.com/items/${itemId}`, {
        signal: controller.signal,
        headers: { Accept: "application/json", "User-Agent": BROWSER_HEADERS["User-Agent"] },
      }),
      fetch(`https://api.mercadolibre.com/items/${itemId}/description`, {
        signal: controller.signal,
        headers: { Accept: "application/json", "User-Agent": BROWSER_HEADERS["User-Agent"] },
      }),
    ]);
    clearTimeout(timer);

    if (itemRes.ok) {
      const item = (await itemRes.json()) as {
        title?: string;
        price?: number;
        original_price?: number | null;
        pictures?: { secure_url?: string; url?: string }[];
      };
      if (item.title) out.title = item.title;
      if (typeof item.price === "number" && item.price > 0) {
        out.price = item.price;
      }
      if (
        typeof item.original_price === "number" &&
        item.original_price > (item.price ?? 0)
      ) {
        out.oldPrice = item.original_price;
      }
      if (Array.isArray(item.pictures)) {
        for (const pic of item.pictures) {
          const u = pic.secure_url || pic.url;
          if (u) out.images.push(u);
        }
      }
    }

    if (descRes.ok) {
      const desc = (await descRes.json()) as { plain_text?: string };
      if (desc.plain_text?.trim()) {
        out.description = desc.plain_text.trim();
      }
    }
  } catch {
    // API pública pode exigir token ou falhar; segue com HTML
  }

  return out;
}

function extractMeliHtmlImages(html: string): string[] {
  const candidates: string[] = [];

  // Galeria PDP (data-zoom traz a versão em alta resolução)
  for (const m of html.matchAll(/data-zoom=["'](https?:\/\/[^"']+)["']/gi)) {
    if (m[1]) candidates.push(m[1]);
  }
  for (const m of html.matchAll(
    /ui-pdp-gallery__figure[\s\S]{0,400}?src=["'](https?:\/\/[^"']+)["']/gi
  )) {
    if (m[1]) candidates.push(m[1]);
  }
  for (const m of html.matchAll(
    /"(https?:\/\/http2\.mlstatic\.com\/D_NQ_NP_[^"]+\.(?:webp|jpg|jpeg|png))"/gi
  )) {
    if (m[1]) candidates.push(m[1]);
  }

  return candidates;
}

function extractMeliHtmlPrices(html: string): {
  price?: number;
  oldPrice?: number;
} {
  let price: number | undefined;
  let oldPrice: number | undefined;

  const currentMatch = html.match(
    /ui-pdp-price__second-line[\s\S]{0,500}?andes-money-amount__fraction[^>]*>([\d.]+)<(?:[\s\S]{0,120}?andes-money-amount__cents[^>]*>(\d{2})<)?/i
  );
  if (currentMatch?.[1]) {
    price = parseBrPrice(
      `${currentMatch[1]},${currentMatch[2] ?? "00"}`
    );
  }

  const prevMatch = html.match(
    /andes-money-amount--previous[\s\S]{0,400}?andes-money-amount__fraction[^>]*>([\d.]+)<(?:[\s\S]{0,120}?andes-money-amount__cents[^>]*>(\d{2})<)?/i
  );
  if (prevMatch?.[1]) {
    oldPrice = parseBrPrice(`${prevMatch[1]},${prevMatch[2] ?? "00"}`);
  }

  if (oldPrice && price && oldPrice <= price) {
    oldPrice = undefined;
  }

  return { price, oldPrice };
}

function extractMeliHtmlDescription(html: string): string | undefined {
  const match = html.match(
    /ui-pdp-description__content[^>]*>([\s\S]*?)<\/p>/i
  );
  if (match?.[1]) {
    const clean = stripHtmlTags(match[1]);
    if (clean.length > 15) return clean;
  }
  return undefined;
}

function extractMeliHtmlRatingAndReviews(html: string): {
  rating?: number;
  reviewCount?: number;
  reviews: ProductReview[];
} {
  let rating: number | undefined;
  let reviewCount: number | undefined;
  const reviews: ProductReview[] = [];

  const avgMatch = html.match(
    /ui-review-capability__rating__average[^>]*>([\d.,]+)</i
  );
  if (avgMatch?.[1]) {
    const n = Number.parseFloat(avgMatch[1].replace(",", "."));
    if (Number.isFinite(n) && n > 0 && n <= 5) {
      rating = Number(n.toFixed(1));
    }
  }

  const countMatch = html.match(
    /ui-review-capability__rating__label[^>]*>([\d.]+)\s+opini/i
  );
  if (countMatch?.[1]) {
    const c = Number.parseInt(countMatch[1].replace(/\./g, ""), 10);
    if (Number.isFinite(c) && c > 0) reviewCount = c;
  }

  const commentBlocks = html
    .split(/ui-review-capability-comments__comment/i)
    .slice(1, 12);

  for (const block of commentBlocks) {
    const contentMatch = block.match(
      /ui-review-capability-comments__comment__content[^>]*>([\s\S]*?)<\/p>/i
    );
    const comment = contentMatch?.[1] ? stripHtmlTags(contentMatch[1]) : "";
    if (comment.length < 3) continue;

    const dateMatch = block.match(
      /ui-review-capability-comments__comment__date[^>]*>([^<]+)</i
    );
    const date = dateMatch?.[1] ? decodeHtmlEntities(dateMatch[1]) : undefined;

    const photos = Array.from(
      block.matchAll(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/gi)
    )
      .map((m) => toHighResImageUrl(m[1], "full"))
      .slice(0, 4);

    reviews.push({
      author: "Comprador Mercado Livre",
      rating: 5,
      comment,
      date,
      photos: photos.length > 0 ? photos : undefined,
    });
  }

  return {
    rating,
    reviewCount,
    reviews: reviews
      .sort((a, b) => (b.photos?.length ?? 0) - (a.photos?.length ?? 0))
      .slice(0, MAX_REVIEWS),
  };
}

export async function scrapeMercadoLivre(
  html: string,
  finalUrl: string,
  isAntiBot: boolean
): Promise<ScrapeResult> {
  const warnings: string[] = [];
  const resolvedUrl = extractCanonicalUrl(html) || finalUrl;

  if (isAntiBot) {
    warnings.push(
      "Mercado Livre aplicou verificação anti-bot no HTML. Tentando API pública e meta tags."
    );
  }

  const itemId = extractMeliItemId(resolvedUrl, html);
  const apiData = itemId ? await fetchMeliPublicApi(itemId) : null;

  const ld = parseJsonLdProducts(html, MAX_REVIEWS);

  const h1Match = html.match(/<h1[^>]*class=["'][^"']*ui-pdp-title[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i);
  const rawTitle =
    apiData?.title ??
    (h1Match?.[1] ? decodeHtmlEntities(h1Match[1]) : undefined) ??
    ld.title ??
    extractMeta(html, ["og:title", "twitter:title"]) ??
    extractTitleTag(html);

  const title = rawTitle
    ?.replace(/\s*[-|:]\s*Mercado Livre.*$/i, "")
    .trim();

  const images = cleanProductImages([
    ...(apiData?.images ?? []),
    ...extractMeliHtmlImages(html),
    ...ld.images,
    ...extractAllMeta(html, "og:image"),
    ...extractAllMeta(html, "twitter:image"),
  ]);

  const { price: htmlPrice, oldPrice: htmlOldPrice } =
    extractMeliHtmlPrices(html);
  const metaPriceRaw = extractMeta(html, [
    "product:price:amount",
    "og:price:amount",
  ]);
  const price =
    apiData?.price ??
    htmlPrice ??
    ld.price ??
    (metaPriceRaw ? parseBrPrice(metaPriceRaw) : undefined);

  const oldPrice = apiData?.oldPrice ?? htmlOldPrice;

  const description =
    apiData?.description ??
    extractMeliHtmlDescription(html) ??
    ld.description ??
    extractMeta(html, ["og:description", "description"]);

  const htmlRev = extractMeliHtmlRatingAndReviews(html);
  const rating = ld.rating ?? htmlRev.rating;
  const reviewCount = ld.reviewCount ?? htmlRev.reviewCount;
  const reviews = (
    htmlRev.reviews.length > 0 ? htmlRev.reviews : ld.reviews
  ).slice(0, MAX_REVIEWS);

  const videoUrl =
    ld.videoUrl ??
    extractMeta(html, ["og:video:secure_url", "og:video:url", "og:video"]);

  const missing: string[] = [];
  if (!title) missing.push("título");
  if (images.length === 0) missing.push("fotos");
  if (!price) missing.push("preço");
  if (reviews.length === 0) missing.push("comentários");
  if (missing.length > 0 && !isAntiBot) {
    warnings.push(
      `Mercado Livre retornou dados parciais (faltou: ${missing.join(", ")}). Complete manualmente se desejar.`
    );
  }

  return {
    title: title || undefined,
    imageUrl: images[0],
    images: images.length > 0 ? images : undefined,
    videoUrl: videoUrl || undefined,
    description: description || undefined,
    store: "mercadolivre",
    price,
    oldPrice,
    rating,
    reviewCount,
    reviews: reviews.length > 0 ? reviews : undefined,
    resolvedUrl,
    warnings: warnings.length > 0 ? warnings : undefined,
    warning: warnings[0],
  };
}
