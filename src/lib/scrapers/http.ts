import {
  isLikelyUiAsset,
  parseBrPrice,
  toHighResImageUrl,
} from "@/lib/utils";
import type { ProductReview } from "@/lib/types";

export const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
  "Cache-Control": "no-cache",
  Pragma: "no-cache",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Upgrade-Insecure-Requests": "1",
};

export function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower.startsWith("10.") ||
    lower.startsWith("192.168.") ||
    lower.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(lower)
  );
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCharCode(Number.parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) =>
      String.fromCharCode(Number.parseInt(dec, 10))
    )
    .replace(/\s+/g, " ")
    .trim();
}

export function stripHtmlTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<\/li>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function extractMeta(html: string, keys: string[]): string | undefined {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(
        `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
        "i"
      ),
      new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
        "i"
      ),
    ];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) return decodeHtmlEntities(match[1]);
    }
  }
  return undefined;
}

export function extractAllMeta(html: string, key: string): string[] {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const results: string[] = [];
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "gi"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      "gi"
    ),
  ];
  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(html)) !== null) {
      if (match[1]) results.push(decodeHtmlEntities(match[1]));
    }
  }
  return results;
}

export function extractCanonicalUrl(html: string): string | undefined {
  const m1 = html.match(
    /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i
  );
  if (m1?.[1]) return decodeHtmlEntities(m1[1]);
  const m2 = html.match(
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i
  );
  return m2?.[1] ? decodeHtmlEntities(m2[1]) : undefined;
}

export function extractTitleTag(html: string): string | undefined {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1] ? decodeHtmlEntities(match[1]) : undefined;
}

function extractClientRedirect(html: string, baseUrl: string): string | null {
  const metaRefresh = html.match(
    /<meta[^>]+http-equiv=["']refresh["'][^>]+content=["'][^"']*url=([^"'\s;]+)/i
  );
  if (metaRefresh?.[1]) {
    try {
      return new URL(metaRefresh[1], baseUrl).href;
    } catch {
      return null;
    }
  }
  const jsRedirect = html.match(
    /window\.location(?:\.href)?\s*=\s*["'](https?:\/\/[^"']+)["']/i
  );
  if (jsRedirect?.[1]) return jsRedirect[1];
  return null;
}

export async function fetchHtmlWithRedirects(
  initialUrl: string,
  timeoutMs = 8000
): Promise<{
  ok: boolean;
  status: number;
  finalUrl: string;
  html: string;
  isAntiBot: boolean;
}> {
  let currentUrl = initialUrl;
  let lastStatus = 0;
  let lastHtml = "";

  // Segue redirects HTTP e até 2 redirects client-side (meta refresh / JS)
  for (let hop = 0; hop < 3; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(currentUrl, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: BROWSER_HEADERS,
      });
      clearTimeout(timer);

      lastStatus = response.status;
      currentUrl = response.url || currentUrl;
      lastHtml = await response.text();

      const nextClientUrl = extractClientRedirect(lastHtml, currentUrl);
      if (
        nextClientUrl &&
        nextClientUrl !== currentUrl &&
        !isBlockedHostname(new URL(nextClientUrl).hostname)
      ) {
        currentUrl = nextClientUrl;
        continue;
      }

      const antiBot =
        lastStatus === 403 ||
        lastStatus === 429 ||
        lastStatus === 503 ||
        /validateCaptcha|Robot Check|automated access|Digite os caracteres|sorry\/index/i.test(
          lastHtml
        );

      return {
        ok: response.ok,
        status: lastStatus,
        finalUrl: currentUrl,
        html: lastHtml,
        isAntiBot: antiBot,
      };
    } catch {
      clearTimeout(timer);
      return {
        ok: false,
        status: lastStatus || 0,
        finalUrl: currentUrl,
        html: lastHtml,
        isAntiBot: false,
      };
    }
  }

  return {
    ok: lastStatus >= 200 && lastStatus < 400,
    status: lastStatus,
    finalUrl: currentUrl,
    html: lastHtml,
    isAntiBot: false,
  };
}

export function cleanProductImages(urls: string[], limit = 10): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of urls) {
    if (!raw || !/^https?:\/\//i.test(raw)) continue;
    if (isLikelyUiAsset(raw)) continue;
    const hiRes = toHighResImageUrl(raw, "full");
    if (!seen.has(hiRes)) {
      seen.add(hiRes);
      out.push(hiRes);
    }
    if (out.length >= limit) break;
  }

  return out;
}

export interface JsonLdExtracted {
  title?: string;
  description?: string;
  images: string[];
  videoUrl?: string;
  price?: number;
  oldPrice?: number;
  rating?: number;
  reviewCount?: number;
  reviews: ProductReview[];
}

function collectProductNodes(
  node: unknown,
  out: Record<string, unknown>[]
): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectProductNodes(item, out);
    return;
  }
  const record = node as Record<string, unknown>;
  const typeVal = record["@type"];
  const isProduct =
    typeVal === "Product" ||
    (Array.isArray(typeVal) && typeVal.includes("Product"));
  if (isProduct) out.push(record);
  if (Array.isArray(record["@graph"])) {
    collectProductNodes(record["@graph"], out);
  }
}

export function parseJsonLdProducts(
  html: string,
  maxReviews = 6
): JsonLdExtracted {
  const extracted: JsonLdExtracted = { images: [], reviews: [] };
  const scriptRegex =
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(html)) !== null) {
    const rawJson = match[1]?.trim();
    if (!rawJson) continue;

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      continue;
    }

    const products: Record<string, unknown>[] = [];
    collectProductNodes(parsed, products);

    for (const prod of products) {
      if (!extracted.title && typeof prod.name === "string") {
        extracted.title = decodeHtmlEntities(prod.name);
      }
      if (!extracted.description && typeof prod.description === "string") {
        extracted.description = decodeHtmlEntities(prod.description);
      }

      const imgField = prod.image;
      if (typeof imgField === "string") {
        extracted.images.push(imgField);
      } else if (Array.isArray(imgField)) {
        for (const item of imgField) {
          if (typeof item === "string") extracted.images.push(item);
          else if (
            item &&
            typeof item === "object" &&
            typeof (item as Record<string, unknown>).url === "string"
          ) {
            extracted.images.push(
              (item as Record<string, unknown>).url as string
            );
          }
        }
      } else if (
        imgField &&
        typeof imgField === "object" &&
        typeof (imgField as Record<string, unknown>).url === "string"
      ) {
        extracted.images.push(
          (imgField as Record<string, unknown>).url as string
        );
      }

      if (!extracted.videoUrl && prod.video && typeof prod.video === "object") {
        const vid = prod.video as Record<string, unknown>;
        const vidUrl = vid.embedUrl ?? vid.contentUrl ?? vid.url;
        if (typeof vidUrl === "string") extracted.videoUrl = vidUrl;
      }

      if (!extracted.price && prod.offers) {
        const offerList = Array.isArray(prod.offers)
          ? prod.offers
          : [prod.offers];
        for (const offer of offerList) {
          if (!offer || typeof offer !== "object") continue;
          const o = offer as Record<string, unknown>;
          const rawP = o.price ?? o.lowPrice;
          if (typeof rawP === "number" && rawP > 0) {
            extracted.price = rawP;
            break;
          }
          if (typeof rawP === "string") {
            const p = parseBrPrice(rawP);
            if (p) {
              extracted.price = p;
              break;
            }
          }
        }
      }

      if (prod.aggregateRating && typeof prod.aggregateRating === "object") {
        const agg = prod.aggregateRating as Record<string, unknown>;
        const rawRating = Number(agg.ratingValue);
        if (
          !extracted.rating &&
          Number.isFinite(rawRating) &&
          rawRating > 0 &&
          rawRating <= 5
        ) {
          extracted.rating = Number(rawRating.toFixed(1));
        }
        const rawCount = Number(agg.reviewCount ?? agg.ratingCount);
        if (
          !extracted.reviewCount &&
          Number.isFinite(rawCount) &&
          rawCount > 0
        ) {
          extracted.reviewCount = Math.round(rawCount);
        }
      }

      if (prod.review) {
        const revList = Array.isArray(prod.review)
          ? prod.review
          : [prod.review];
        for (const rev of revList.slice(0, maxReviews)) {
          if (!rev || typeof rev !== "object") continue;
          const r = rev as Record<string, unknown>;
          const comment =
            typeof r.reviewBody === "string"
              ? decodeHtmlEntities(r.reviewBody)
              : typeof r.description === "string"
              ? decodeHtmlEntities(r.description)
              : "";
          if (!comment) continue;

          let author = "Comprador verificado";
          if (typeof r.author === "string") {
            author = decodeHtmlEntities(r.author);
          } else if (
            r.author &&
            typeof r.author === "object" &&
            typeof (r.author as Record<string, unknown>).name === "string"
          ) {
            author = decodeHtmlEntities(
              (r.author as Record<string, unknown>).name as string
            );
          }

          let rating = 5;
          if (r.reviewRating && typeof r.reviewRating === "object") {
            const rv = Number(
              (r.reviewRating as Record<string, unknown>).ratingValue
            );
            if (Number.isFinite(rv) && rv >= 1 && rv <= 5) {
              rating = Math.round(rv);
            }
          }

          const date =
            typeof r.datePublished === "string" ? r.datePublished : undefined;

          const photos: string[] = [];
          const rawMedia = r.image ?? r.associatedMedia;
          const mediaArr = Array.isArray(rawMedia)
            ? rawMedia
            : rawMedia
            ? [rawMedia]
            : [];
          for (const m of mediaArr) {
            let url = "";
            if (typeof m === "string") url = m;
            else if (m && typeof m === "object") {
              const obj = m as Record<string, unknown>;
              if (typeof obj.contentUrl === "string") url = obj.contentUrl;
              else if (typeof obj.url === "string") url = obj.url;
            }
            if (/^https?:\/\//i.test(url) && !isLikelyUiAsset(url)) {
              photos.push(toHighResImageUrl(url, "full"));
            }
          }

          extracted.reviews.push({
            author,
            rating,
            comment,
            date,
            photos:
              photos.length > 0
                ? Array.from(new Set(photos)).slice(0, 4)
                : undefined,
          });
        }
      }
    }
  }

  return extracted;
}
