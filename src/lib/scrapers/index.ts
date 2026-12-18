import { detectStoreFromUrl } from "@/lib/utils";
import type { ScrapeResult } from "@/lib/types";
import { fetchHtmlWithRedirects, isBlockedHostname } from "./http";
import { scrapeAmazon } from "./amazon";
import { scrapeMercadoLivre } from "./mercadolivre";
import { scrapeGeneric } from "./generic";

export async function runProductScrape(rawUrl: string): Promise<{
  status: number;
  data?: ScrapeResult;
  error?: string;
}> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { status: 400, error: "Informe um link válido para buscar os dados." };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    return { status: 400, error: "URL inválida. Inclua http:// ou https://." };
  }

  if (
    (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") ||
    isBlockedHostname(parsedUrl.hostname)
  ) {
    return { status: 400, error: "Endereço não permitido para captura." };
  }

  const initialStore = detectStoreFromUrl(parsedUrl.href);
  const fetched = await fetchHtmlWithRedirects(parsedUrl.href, 8000);
  const finalStore = detectStoreFromUrl(fetched.finalUrl) ?? initialStore;

  if (!fetched.html && !fetched.ok) {
    const warning =
      "Não foi possível acessar o link (tempo esgotado ou bloqueio da loja). Preencha os campos manualmente.";
    return {
      status: 200,
      data: {
        store: finalStore,
        resolvedUrl: fetched.finalUrl,
        warnings: [warning],
        warning,
      },
    };
  }

  if (finalStore === "amazon") {
    return {
      status: 200,
      data: scrapeAmazon(fetched.html, fetched.finalUrl, fetched.isAntiBot),
    };
  }

  if (finalStore === "mercadolivre") {
    return {
      status: 200,
      data: await scrapeMercadoLivre(
        fetched.html,
        fetched.finalUrl,
        fetched.isAntiBot
      ),
    };
  }

  return {
    status: 200,
    data: scrapeGeneric(
      fetched.html,
      fetched.finalUrl,
      finalStore,
      fetched.isAntiBot
    ),
  };
}
