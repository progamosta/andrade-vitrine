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

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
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
