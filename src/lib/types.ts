export type StoreType = "amazon" | "mercadolivre";

export type CategoryType =
  | "Periféricos"
  | "Áudio"
  | "Hardware"
  | "Smartphones"
  | "Acessórios";

export type FilterCategory = "Todos" | CategoryType;

export type SortOption = "recentes" | "menor_preco";

export interface Product {
  id: string;
  title: string;
  imageUrl: string;
  category: CategoryType;
  store: StoreType;
  price: number;
  oldPrice?: number;
  affiliateUrl: string;
  curatorNote?: string;
  active: boolean;
  clicks: number;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export type ProductInput = Omit<
  Product,
  "id" | "clicks" | "createdAt" | "updatedAt"
>;

export interface ScrapeResult {
  title?: string;
  imageUrl?: string;
  store?: StoreType;
  price?: number;
  warning?: string;
}
