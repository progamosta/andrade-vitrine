import { INITIAL_SEED_PRODUCTS } from "./seed";
import type { Product, ProductInput, ProductReview } from "./types";
import { MAX_REVIEWS, toHighResImageUrl } from "./utils";

const STORAGE_KEY = "andrade_offers_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function normalizeProduct(raw: Product): Product {
  const seedMatch = INITIAL_SEED_PRODUCTS.find((item) => item.id === raw.id);
  const rawImages =
    Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images.filter(Boolean)
      : seedMatch?.images ?? (raw.imageUrl ? [raw.imageUrl] : []);
  const images = Array.from(
    new Set(rawImages.map((u) => toHighResImageUrl(u, "full")))
  );

  // Só usa reviews do seed se a chave "reviews" nunca existiu no objeto salvo
  const hasReviewsField = "reviews" in raw;
  const rawReviews = hasReviewsField ? raw.reviews : seedMatch?.reviews;

  const reviews = rawReviews?.slice(0, MAX_REVIEWS).map((rev, idx) => {
    const seedRev = seedMatch?.reviews?.[idx];
    const photos =
      rev.photos && rev.photos.length > 0
        ? rev.photos.map((p) => toHighResImageUrl(p, "full"))
        : !hasReviewsField
        ? seedRev?.photos?.map((p) => toHighResImageUrl(p, "full"))
        : undefined;
    return {
      ...rev,
      photos: photos && photos.length > 0 ? photos : undefined,
    };
  });

  return {
    ...raw,
    imageUrl: toHighResImageUrl(raw.imageUrl || images[0] || "", "full"),
    images,
    videoUrl: "videoUrl" in raw ? raw.videoUrl : seedMatch?.videoUrl,
    description:
      typeof raw.description === "string"
        ? raw.description
        : seedMatch?.description ?? raw.curatorNote ?? "",
    rating: "rating" in raw ? raw.rating : seedMatch?.rating,
    reviewCount: "reviewCount" in raw ? raw.reviewCount : seedMatch?.reviewCount,
    reviews,
  };
}

function writeAll(products: Product[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function upsertInCache(product: Product): Product[] {
  const all = productStorage.getAll();
  const exists = all.some((item) => item.id === product.id);
  const next = exists
    ? all.map((item) => (item.id === product.id ? product : item))
    : [product, ...all];
  writeAll(next);
  return next;
}

export { INITIAL_SEED_PRODUCTS };

export const productStorage = {
  getAll(): Product[] {
    if (!isBrowser()) return INITIAL_SEED_PRODUCTS;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      writeAll(INITIAL_SEED_PRODUCTS);
      return INITIAL_SEED_PRODUCTS;
    }
    try {
      const parsed = JSON.parse(raw) as Product[];
      if (!Array.isArray(parsed)) {
        writeAll(INITIAL_SEED_PRODUCTS);
        return INITIAL_SEED_PRODUCTS;
      }
      return parsed.map(normalizeProduct);
    } catch {
      writeAll(INITIAL_SEED_PRODUCTS);
      return INITIAL_SEED_PRODUCTS;
    }
  },

  getActive(): Product[] {
    return this.getAll().filter((item) => item.active);
  },

  getById(id: string): Product | null {
    return this.getAll().find((item) => item.id === id) ?? null;
  },

  async syncActive(): Promise<Product[]> {
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      if (!res.ok) return this.getActive();
      const data = (await res.json()) as { products?: Product[] };
      if (!Array.isArray(data.products)) return this.getActive();

      const normalized = data.products.map(normalizeProduct);
      const inactiveLocal = this.getAll().filter((item) => !item.active);
      const activeIds = new Set(normalized.map((p) => p.id));
      writeAll([
        ...normalized,
        ...inactiveLocal.filter((item) => !activeIds.has(item.id)),
      ]);
      return normalized;
    } catch {
      return this.getActive();
    }
  },

  async syncAllAdmin(): Promise<Product[]> {
    try {
      const res = await fetch("/api/products?all=1", { cache: "no-store" });
      if (!res.ok) return this.getAll();
      const data = (await res.json()) as { products?: Product[] };
      if (!Array.isArray(data.products)) return this.getAll();

      const normalized = data.products.map(normalizeProduct);
      writeAll(normalized);
      return normalized;
    } catch {
      return this.getAll();
    }
  },

  async fetchById(id: string): Promise<Product | null> {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      if (!res.ok) return this.getById(id);
      const data = (await res.json()) as { product?: Product };
      if (!data.product) return this.getById(id);
      const normalized = normalizeProduct(data.product);
      upsertInCache(normalized);
      return normalized;
    } catch {
      return this.getById(id);
    }
  },

  async create(input: ProductInput): Promise<Product> {
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (res.ok) {
        const data = (await res.json()) as { product: Product };
        const normalized = normalizeProduct(data.product);
        upsertInCache(normalized);
        return normalized;
      }
    } catch {
      // Fallback local se offline
    }

    const now = new Date().toISOString();
    const images =
      input.images && input.images.length > 0
        ? input.images
        : input.imageUrl
        ? [input.imageUrl]
        : [];
    const newProduct: Product = {
      ...input,
      imageUrl: input.imageUrl || images[0] || "",
      images,
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      clicks: 0,
      createdAt: now,
      updatedAt: now,
    };
    writeAll([newProduct, ...this.getAll()]);
    return newProduct;
  },

  async update(id: string, patch: Partial<ProductInput>): Promise<Product | null> {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = (await res.json()) as { product: Product };
        const normalized = normalizeProduct(data.product);
        upsertInCache(normalized);
        return normalized;
      }
    } catch {
      // Fallback local
    }

    const all = this.getAll();
    let edited: Product | null = null;
    const updated = all.map((item) => {
      if (item.id !== id) return item;
      const mergedImages =
        patch.images && patch.images.length > 0
          ? patch.images
          : patch.imageUrl
          ? [patch.imageUrl, ...item.images.filter((u) => u !== patch.imageUrl)]
          : item.images;
      edited = {
        ...item,
        ...patch,
        images: mergedImages,
        imageUrl: patch.imageUrl ?? mergedImages[0] ?? item.imageUrl,
        updatedAt: new Date().toISOString(),
      };
      return edited;
    });
    if (edited) writeAll(updated);
    return edited;
  },

  async toggleActive(id: string, active: boolean): Promise<Product[]> {
    await this.update(id, { active });
    return this.getAll();
  },

  incrementClick(id: string): Product[] {
    const updated = this.getAll().map((item) =>
      item.id === id ? { ...item, clicks: item.clicks + 1 } : item
    );
    writeAll(updated);
    if (isBrowser()) {
      void fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "click" }),
      }).catch(() => {});
    }
    return updated;
  },

  async addReview(
    productId: string,
    payload: { rating: number; comment: string; photos?: string[] }
  ): Promise<{ product?: Product; error?: string }> {
    const res = await fetch(
      `/api/products/${encodeURIComponent(productId)}/reviews`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = (await res.json()) as { product?: Product; error?: string };
    if (!res.ok || !data.product) {
      return { error: data.error || "Não foi possível enviar sua avaliação." };
    }
    const normalized = normalizeProduct(data.product);
    upsertInCache(normalized);
    return { product: normalized };
  },

  async remove(id: string): Promise<Product[]> {
    try {
      await fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    } catch {
      // Fallback local
    }
    const updated = this.getAll().filter((item) => item.id !== id);
    writeAll(updated);
    return updated;
  },

  resetSeed(): Product[] {
    writeAll(INITIAL_SEED_PRODUCTS);
    return INITIAL_SEED_PRODUCTS;
  },
};
