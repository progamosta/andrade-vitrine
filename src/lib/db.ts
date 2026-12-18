import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { INITIAL_SEED_PRODUCTS } from "./seed";
import { MAX_REVIEWS, toHighResImageUrl } from "./utils";
import type {
  CategoryType,
  Product,
  ProductInput,
  ProductReview,
  StoreType,
} from "./types";
import type { UserProfile } from "./users";

interface DbSchema {
  products: Product[];
  users: Record<string, UserProfile>;
}

const globalForDb = globalThis as unknown as {
  __andradeDb?: DbSchema;
  __andradeDbLoaded?: boolean;
};

const LOCAL_DB_PATH = path.join(process.cwd(), "data", "db.json");
const TMP_DB_PATH = path.join(os.tmpdir(), "andrade-db.json");

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function normalizeProduct(raw: Product): Product {
  const rawImages =
    Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images.filter(Boolean)
      : raw.imageUrl
      ? [raw.imageUrl]
      : [];
  const images = Array.from(
    new Set(rawImages.map((u) => toHighResImageUrl(u, "full")))
  );
  const reviews = Array.isArray(raw.reviews)
    ? raw.reviews.slice(0, MAX_REVIEWS).map((rev) => ({
        ...rev,
        photos:
          rev.photos && rev.photos.length > 0
            ? rev.photos.map((p) => toHighResImageUrl(p, "full"))
            : undefined,
      }))
    : undefined;

  return {
    ...raw,
    imageUrl: toHighResImageUrl(raw.imageUrl || images[0] || "", "full"),
    images,
    description: raw.description ?? raw.curatorNote ?? "",
    reviews,
  };
}

async function readJsonFile(filePath: string): Promise<DbSchema | null> {
  try {
    const content = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(content) as Partial<DbSchema>;
    if (!parsed || !Array.isArray(parsed.products)) return null;
    return {
      products: parsed.products.map(normalizeProduct),
      users: parsed.users && typeof parsed.users === "object" ? parsed.users : {},
    };
  } catch {
    return null;
  }
}

async function persistDb(data: DbSchema): Promise<void> {
  const payload = JSON.stringify(data, null, 2);
  try {
    await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
    await fs.writeFile(LOCAL_DB_PATH, payload, "utf-8");
    return;
  } catch {
    // Em ambientes serverless read-only (ex.: Vercel), persiste em /tmp
  }
  try {
    await fs.writeFile(TMP_DB_PATH, payload, "utf-8");
  } catch {
    // Mantém em memória caso o ambiente bloqueie escrita em disco
  }
}

async function ensureDb(): Promise<DbSchema> {
  if (globalForDb.__andradeDb && globalForDb.__andradeDbLoaded) {
    return globalForDb.__andradeDb;
  }

  const fromLocal = await readJsonFile(LOCAL_DB_PATH);
  const fromTmp = fromLocal ? null : await readJsonFile(TMP_DB_PATH);
  const loaded = fromLocal ?? fromTmp ?? {
    products: INITIAL_SEED_PRODUCTS.map(normalizeProduct),
    users: {},
  };

  globalForDb.__andradeDb = loaded;
  globalForDb.__andradeDbLoaded = true;

  if (!fromLocal && !fromTmp) {
    await persistDb(loaded);
  }

  return loaded;
}

/**
 * Repositório server-side unificado.
 * Persiste em data/db.json (local) ou /tmp/andrade-db.json (serverless),
 * pronto para trocar por Vercel Postgres / Supabase mantendo as mesmas funções.
 */
export const serverDb = {
  async getProducts(includeInactive = false): Promise<Product[]> {
    const db = await ensureDb();
    return includeInactive
      ? db.products
      : db.products.filter((item) => item.active);
  },

  async getProductById(id: string): Promise<Product | null> {
    const db = await ensureDb();
    return db.products.find((item) => item.id === id) ?? null;
  },

  async createProduct(input: ProductInput): Promise<Product> {
    const db = await ensureDb();
    const now = new Date().toISOString();
    const images =
      input.images && input.images.length > 0
        ? input.images.map((u) => toHighResImageUrl(u, "full"))
        : input.imageUrl
        ? [toHighResImageUrl(input.imageUrl, "full")]
        : [];

    const created: Product = {
      ...input,
      imageUrl: images[0] || "",
      images,
      reviews: input.reviews?.slice(0, MAX_REVIEWS),
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      clicks: 0,
      createdAt: now,
      updatedAt: now,
    };

    db.products = [created, ...db.products];
    await persistDb(db);
    return created;
  },

  async updateProduct(
    id: string,
    patch: Partial<ProductInput>
  ): Promise<Product | null> {
    const db = await ensureDb();
    let updatedItem: Product | null = null;

    db.products = db.products.map((item) => {
      if (item.id !== id) return item;
      const mergedImages =
        patch.images && patch.images.length > 0
          ? patch.images.map((u) => toHighResImageUrl(u, "full"))
          : patch.imageUrl
          ? [
              toHighResImageUrl(patch.imageUrl, "full"),
              ...item.images.filter((u) => u !== patch.imageUrl),
            ]
          : item.images;

      updatedItem = {
        ...item,
        ...patch,
        images: mergedImages,
        imageUrl: patch.imageUrl
          ? toHighResImageUrl(patch.imageUrl, "full")
          : mergedImages[0] ?? item.imageUrl,
        reviews:
          "reviews" in patch
            ? patch.reviews?.slice(0, MAX_REVIEWS)
            : item.reviews,
        updatedAt: new Date().toISOString(),
      };
      return updatedItem;
    });

    if (updatedItem) {
      await persistDb(db);
    }
    return updatedItem;
  },

  async deleteProduct(id: string): Promise<boolean> {
    const db = await ensureDb();
    const before = db.products.length;
    db.products = db.products.filter((item) => item.id !== id);
    if (db.products.length === before) return false;
    await persistDb(db);
    return true;
  },

  async incrementClick(id: string): Promise<Product | null> {
    const db = await ensureDb();
    let updatedItem: Product | null = null;
    db.products = db.products.map((item) => {
      if (item.id !== id) return item;
      updatedItem = { ...item, clicks: item.clicks + 1 };
      return updatedItem;
    });
    if (updatedItem) {
      await persistDb(db);
    }
    return updatedItem;
  },

  async addReview(
    productId: string,
    review: ProductReview
  ): Promise<Product | null> {
    const db = await ensureDb();
    let updatedItem: Product | null = null;

    db.products = db.products.map((item) => {
      if (item.id !== productId) return item;

      const existingReviews = item.reviews ?? [];
      const cleanPhotos = review.photos
        ?.map((u) => u.trim())
        .filter((u) => /^https?:\/\//i.test(u))
        .map((u) => toHighResImageUrl(u, "full"))
        .slice(0, 4);

      const newReview: ProductReview = {
        author: review.author.trim() || "Comprador verificado",
        rating: Math.min(5, Math.max(1, Math.round(review.rating))),
        comment: review.comment.trim(),
        date: review.date || "agora",
        photos: cleanPhotos && cleanPhotos.length > 0 ? cleanPhotos : undefined,
      };

      const nextReviews = [newReview, ...existingReviews].slice(0, MAX_REVIEWS);
      const prevCount = item.reviewCount ?? existingReviews.length;
      const prevAvg = item.rating ?? 0;
      const nextCount = prevCount + 1;
      const nextAvg = Number(
        ((prevAvg * prevCount + newReview.rating) / nextCount).toFixed(1)
      );

      updatedItem = {
        ...item,
        reviews: nextReviews,
        reviewCount: nextCount,
        rating: nextAvg,
        updatedAt: new Date().toISOString(),
      };
      return updatedItem;
    });

    if (updatedItem) {
      await persistDb(db);
    }
    return updatedItem;
  },

  async ensureUser(input: {
    email: string;
    name?: string | null;
    image?: string | null;
  }): Promise<{ profile: UserProfile; isNew: boolean }> {
    const db = await ensureDb();
    const key = normalizeEmail(input.email);
    const existing = db.users[key];
    const now = new Date().toISOString();

    if (existing) {
      const nextName = input.name?.trim() || existing.name;
      const nextImage = input.image?.trim() || existing.image;
      if (nextName !== existing.name || nextImage !== existing.image) {
        const updated: UserProfile = {
          ...existing,
          name: nextName,
          image: nextImage,
          updatedAt: now,
        };
        db.users[key] = updated;
        await persistDb(db);
        return { profile: updated, isNew: false };
      }
      return { profile: existing, isNew: false };
    }

    const created: UserProfile = {
      email: key,
      name: input.name?.trim() || key.split("@")[0],
      image: input.image?.trim() || "",
      preferredCategories: [],
      preferredStores: [],
      createdAt: now,
      updatedAt: now,
    };
    db.users[key] = created;
    await persistDb(db);
    return { profile: created, isNew: true };
  },

  async updateUserPreferences(
    email: string,
    prefs: {
      preferredCategories: CategoryType[];
      preferredStores: StoreType[];
    }
  ): Promise<UserProfile | null> {
    const db = await ensureDb();
    const key = normalizeEmail(email);
    const existing = db.users[key];
    if (!existing) return null;

    const updated: UserProfile = {
      ...existing,
      preferredCategories: prefs.preferredCategories,
      preferredStores: prefs.preferredStores,
      updatedAt: new Date().toISOString(),
    };
    db.users[key] = updated;
    await persistDb(db);
    return updated;
  },
};
