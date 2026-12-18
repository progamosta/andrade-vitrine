import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CategoryType, StoreType } from "./types";

export const CATEGORIES: CategoryType[] = [
  "Periféricos",
  "Áudio",
  "Hardware",
  "Smartphones",
  "Acessórios",
];

export const MAX_REVIEWS = 6;

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeSearchText(text?: string | null): string {
  return (text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export type ImageSize = "thumb" | "card" | "full";

const IMAGE_WIDTH: Record<ImageSize, number> = {
  thumb: 240,
  card: 640,
  full: 1500,
};

/**
 * Converte URLs de miniatura das lojas para a maior resolução disponível.
 * - Amazon: troca o segmento de tamanho (._AC_SX300_.) por ._AC_SL{n}_.
 * - Mercado Livre: troca o sufixo de tamanho (-I, -V, -W...) por -O (original)
 * - Unsplash: ajusta a largura pedida conforme o uso
 */
export function toHighResImageUrl(url: string, size: ImageSize = "full"): string {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    if (host.includes("images.unsplash.com")) {
      parsed.searchParams.set("w", String(IMAGE_WIDTH[size]));
      parsed.searchParams.set("q", "85");
      return parsed.toString();
    }

    if (
      host.includes("media-amazon.com") ||
      host.includes("images-amazon.com") ||
      host.includes("ssl-images-amazon.com")
    ) {
      const target = `._AC_SL${IMAGE_WIDTH[size]}_.`;
      if (/\._[^/]+_\.(jpe?g|png|webp|gif)$/i.test(parsed.pathname)) {
        parsed.pathname = parsed.pathname.replace(
          /\._[^/]+_\.(jpe?g|png|webp|gif)$/i,
          `${target}$1`
        );
      } else {
        parsed.pathname = parsed.pathname.replace(
          /\.(jpe?g|png|webp)$/i,
          `${target}$1`
        );
      }
      return parsed.toString();
    }

    if (host.includes("mlstatic.com")) {
      parsed.pathname = parsed.pathname.replace(
        /-[A-Z]\.(webp|jpe?g|png)$/,
        "-O.$1"
      );
      return parsed.toString();
    }

    return url;
  } catch {
    return url;
  }
}

export function isLikelyUiAsset(url: string): boolean {
  return /sprite|pixel|transparent|logo|icon|badge|banner|\/images\/G\/|\.gif(\?|$)|\.svg(\?|$)/i.test(
    url
  );
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatRelativeTime(isoDate: string): string {
  if (!isoDate) return "Atualizado agora";
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60000));

  if (diffMin < 1) return "Atualizado agora";
  if (diffMin < 60) return `Atualizado há ${diffMin}min`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Atualizado há ${diffHours}h`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Atualizado há 1d";
  return `Atualizado há ${diffDays}d`;
}

export function getStoreLabel(store: StoreType): string {
  return store === "amazon" ? "Amazon" : "Mercado Livre";
}

export function getStoreCtaLabel(store: StoreType): string {
  return store === "amazon" ? "Ver na Amazon" : "Ver no Mercado Livre";
}

export function detectStoreFromUrl(url: string): StoreType | undefined {
  const lower = url.toLowerCase();
  if (lower.includes("amazon.") || lower.includes("amzn.to") || lower.includes("a.co/")) {
    return "amazon";
  }
  if (
    lower.includes("mercadolivre.") ||
    lower.includes("mercadolibre.") ||
    lower.includes("meli.la")
  ) {
    return "mercadolivre";
  }
  return undefined;
}

export function parseBrPrice(raw: string): number | undefined {
  const cleaned = raw.replace(/[^\d.,]/g, "").trim();
  if (!cleaned) return undefined;
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}
