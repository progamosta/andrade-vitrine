import { NextResponse } from "next/server";
import {
  MAX_REVIEWS,
  detectStoreFromUrl,
  isLikelyUiAsset,
  parseBrPrice,
  toHighResImageUrl,
} from "@/lib/utils";
import type { ProductReview, ScrapeResult } from "@/lib/types";

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(html: string, keys: string[]): string | undefined {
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
      if (match?.[1]) {
        return decodeHtmlEntities(match[1]);
      }
    }
  }
  return undefined;
}

function extractAllMeta(html: string, key: string): string[] {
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
      if (match[1]) {
        results.push(decodeHtmlEntities(match[1]));
      }
    }
  }
  return results;
}

function extractTitleTag(html: string): string | undefined {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1] ? decodeHtmlEntities(match[1]) : undefined;
}

function isBlockedHostname(hostname: string): boolean {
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

interface JsonLdExtracted {
  title?: string;
  description?: string;
  images: string[];
  videoUrl?: string;
  price?: number;
  rating?: number;
  reviewCount?: number;
  reviews: ProductReview[];
}

function collectProductNodes(node: unknown, out: Record<string, unknown>[]): void {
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
  if (isProduct) {
    out.push(record);
  }
  if (Array.isArray(record["@graph"])) {
    collectProductNodes(record["@graph"], out);
  }
}

function parseJsonLdProducts(html: string): JsonLdExtracted {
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

      // Imagens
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

      // Vídeo
      if (!extracted.videoUrl && prod.video && typeof prod.video === "object") {
        const vid = prod.video as Record<string, unknown>;
        const vidUrl = vid.embedUrl ?? vid.contentUrl ?? vid.url;
        if (typeof vidUrl === "string") extracted.videoUrl = vidUrl;
      }

      // Preço (offers)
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

      // Avaliação agregada
      if (
        prod.aggregateRating &&
        typeof prod.aggregateRating === "object"
      ) {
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

      // Avaliações individuais (até MAX_REVIEWS = 6, com fotos quando disponíveis)
      if (prod.review) {
        const revList = Array.isArray(prod.review)
          ? prod.review
          : [prod.review];
        for (const rev of revList.slice(0, MAX_REVIEWS)) {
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
            if (
              /^https?:\/\//i.test(url) &&
              !isLikelyUiAsset(url)
            ) {
              photos.push(toHighResImageUrl(url, "full"));
            }
          }

          extracted.reviews.push({
            author,
            rating,
            comment,
            date,
            photos: photos.length > 0 ? Array.from(new Set(photos)).slice(0, 4) : undefined,
          });
        }
      }
    }
  }

  return extracted;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    const rawUrl = body.url?.trim();

    if (!rawUrl) {
      return NextResponse.json(
        { error: "Informe um link válido para buscar os dados." },
        { status: 400 }
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      return NextResponse.json(
        { error: "URL inválida. Inclua http:// ou https://." },
        { status: 400 }
      );
    }

    if (
      (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") ||
      isBlockedHostname(parsedUrl.hostname)
    ) {
      return NextResponse.json(
        { error: "Endereço não permitido para captura." },
        { status: 400 }
      );
    }

    const detectedInitial = detectStoreFromUrl(parsedUrl.href);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    try {
      const response = await fetch(parsedUrl.href, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        },
      });

      clearTimeout(timeoutId);

      const finalStore =
        detectStoreFromUrl(response.url) ?? detectedInitial;

      if (!response.ok) {
        const fallback: ScrapeResult = {
          store: finalStore,
          warning:
            "A loja bloqueou a leitura automática. Loja detectada — preencha os campos manualmente.",
        };
        return NextResponse.json(fallback);
      }

      const html = await response.text();
      const ld = parseJsonLdProducts(html);

      const rawTitle =
        ld.title ??
        extractMeta(html, ["og:title", "twitter:title"]) ??
        extractTitleTag(html);

      const cleanTitle = rawTitle
        ?.replace(/\s*[-|:]\s*(Amazon\.com\.br|Mercado Livre).*$/i, "")
        .trim();

      const ogImages = [
        ...extractAllMeta(html, "og:image"),
        ...extractAllMeta(html, "og:image:secure_url"),
        ...extractAllMeta(html, "twitter:image"),
      ];

      const uniqueImages = Array.from(
        new Set(
          [...ld.images, ...ogImages]
            .filter((u) => /^https?:\/\//i.test(u) && !isLikelyUiAsset(u))
            .map((u) => toHighResImageUrl(u, "full"))
        )
      ).slice(0, 8);

      const videoUrl =
        ld.videoUrl ??
        extractMeta(html, ["og:video:secure_url", "og:video:url", "og:video"]);

      const description =
        ld.description ??
        extractMeta(html, ["og:description", "twitter:description", "description"]);

      const metaPriceRaw = extractMeta(html, [
        "product:price:amount",
        "og:price:amount",
      ]);
      const price =
        ld.price ??
        (metaPriceRaw ? parseBrPrice(metaPriceRaw) : undefined);

      const missingParts: string[] = [];
      if (!price) missingParts.push("preço");
      if (!ld.rating) missingParts.push("avaliações");

      const warning =
        !cleanTitle && uniqueImages.length === 0
          ? "Não foi possível ler OpenGraph/JSON-LD deste link (proteção da loja). Preencha manualmente."
          : missingParts.length > 0
          ? `Dados parciais capturados. Complete manualmente: ${missingParts.join(", ")}.`
          : undefined;

      const result: ScrapeResult = {
        title: cleanTitle || undefined,
        imageUrl: uniqueImages[0],
        images: uniqueImages.length > 0 ? uniqueImages : undefined,
        videoUrl: videoUrl || undefined,
        description: description || undefined,
        store: finalStore,
        price,
        rating: ld.rating,
        reviewCount: ld.reviewCount,
        reviews: ld.reviews.length > 0 ? ld.reviews : undefined,
        warning,
      };

      return NextResponse.json(result);
    } catch {
      clearTimeout(timeoutId);
      const fallback: ScrapeResult = {
        store: detectedInitial,
        warning:
          "Tempo esgotado ou bloqueio da loja. Preencha os dados manualmente abaixo.",
      };
      return NextResponse.json(fallback);
    }
  } catch {
    return NextResponse.json(
      { error: "Não foi possível processar a requisição." },
      { status: 400 }
    );
  }
}
