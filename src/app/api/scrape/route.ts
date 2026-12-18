import { NextResponse } from "next/server";
import { detectStoreFromUrl, parseBrPrice } from "@/lib/utils";
import type { ScrapeResult } from "@/lib/types";

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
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

function extractTitleTag(html: string): string | undefined {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1] ? decodeHtmlEntities(match[1]) : undefined;
}

function extractJsonLdPrice(html: string): number | undefined {
  const match = html.match(/"price"\s*:\s*"?(\d+(?:[.,]\d{1,2})?)"?/i);
  if (!match?.[1]) return undefined;
  return parseBrPrice(match[1]);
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
    const timeoutId = setTimeout(() => controller.abort(), 6500);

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
      const rawTitle =
        extractMeta(html, ["og:title", "twitter:title"]) ??
        extractTitleTag(html);
      const imageUrl = extractMeta(html, [
        "og:image",
        "twitter:image",
        "og:image:secure_url",
      ]);
      const metaPriceRaw = extractMeta(html, [
        "product:price:amount",
        "og:price:amount",
      ]);
      const price =
        (metaPriceRaw ? parseBrPrice(metaPriceRaw) : undefined) ??
        extractJsonLdPrice(html);

      const cleanTitle = rawTitle
        ?.replace(/\s*[-|:]\s*(Amazon\.com\.br|Mercado Livre).*$/i, "")
        .trim();

      const result: ScrapeResult = {
        title: cleanTitle || undefined,
        imageUrl: imageUrl || undefined,
        store: finalStore,
        price,
        warning:
          !cleanTitle && !imageUrl
            ? "Não foi possível ler OpenGraph deste link. Preencha os dados manualmente."
            : undefined,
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
