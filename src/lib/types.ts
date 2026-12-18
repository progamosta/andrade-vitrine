export type StoreType = "amazon" | "mercadolivre";

export type CategoryType =
  | "Periféricos"
  | "Áudio"
  | "Hardware"
  | "Smartphones"
  | "Acessórios";

export type FilterCategory = "Todos" | CategoryType;

export type SortOption = "recentes" | "menor_preco" | "melhor_avaliados";

export interface ProductReview {
  author: string;
  rating: number; // 0 a 5
  comment: string;
  date?: string;
  photos?: string[]; // URLs das fotos enviadas pelo comprador
}

export interface Product {
  id: string;
  title: string;
  imageUrl: string;
  images: string[];
  videoUrl?: string;
  description: string;
  category: CategoryType;
  store: StoreType;
  price: number;
  oldPrice?: number;
  rating?: number;
  reviewCount?: number;
  reviews?: ProductReview[];
  affiliateUrl: string;
  curatorNote?: string;
  active: boolean;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

export type ProductInput = Omit<
  Product,
  "id" | "clicks" | "createdAt" | "updatedAt"
>;

export interface ScrapeResult {
  title?: string;
  imageUrl?: string;
  images?: string[];
  videoUrl?: string;
  description?: string;
  store?: StoreType;
  price?: number;
  oldPrice?: number;
  rating?: number;
  reviewCount?: number;
  reviews?: ProductReview[];
  resolvedUrl?: string;
  warnings?: string[];
  warning?: string;
}
