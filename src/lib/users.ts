import type { CategoryType, StoreType } from "./types";

const USERS_STORAGE_KEY = "andrade_users_v1";

export interface UserProfile {
  email: string;
  name: string;
  image: string;
  preferredCategories: CategoryType[];
  preferredStores: StoreType[];
  createdAt: string;
  updatedAt: string;
}

export interface EnsureUserResult {
  profile: UserProfile;
  isNew: boolean;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function readMap(): Record<string, UserProfile> {
  if (!isBrowser()) return {};
  const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, UserProfile>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeMap(map: Record<string, UserProfile>): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(map));
}

/**
 * Camada isolada de usuários e preferências (localStorage no MVP).
 * Pronta para migração futura para Supabase/Postgres mantendo as assinaturas.
 */
export const userStorage = {
  getAll(): UserProfile[] {
    return Object.values(readMap());
  },

  getByEmail(email: string): UserProfile | null {
    const key = normalizeEmail(email);
    const map = readMap();
    return map[key] ?? null;
  },

  ensureUser(input: {
    email: string;
    name?: string | null;
    image?: string | null;
  }): EnsureUserResult {
    const key = normalizeEmail(input.email);
    const map = readMap();
    const existing = map[key];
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
        map[key] = updated;
        writeMap(map);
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

    map[key] = created;
    writeMap(map);
    return { profile: created, isNew: true };
  },

  updatePreferences(
    email: string,
    prefs: {
      preferredCategories: CategoryType[];
      preferredStores: StoreType[];
    }
  ): UserProfile | null {
    const key = normalizeEmail(email);
    const map = readMap();
    const existing = map[key];
    if (!existing) return null;

    const updated: UserProfile = {
      ...existing,
      preferredCategories: prefs.preferredCategories,
      preferredStores: prefs.preferredStores,
      updatedAt: new Date().toISOString(),
    };

    map[key] = updated;
    writeMap(map);
    return updated;
  },

  async syncEnsureUser(input: {
    email: string;
    name?: string | null;
    image?: string | null;
  }): Promise<EnsureUserResult> {
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ensure" }),
      });
      if (res.ok) {
        const data = (await res.json()) as EnsureUserResult;
        if (data.profile) {
          const map = readMap();
          map[normalizeEmail(data.profile.email)] = data.profile;
          writeMap(map);
          return data;
        }
      }
    } catch {
      // Fallback local
    }
    return this.ensureUser(input);
  },

  async syncPreferences(
    email: string,
    prefs: {
      preferredCategories: CategoryType[];
      preferredStores: StoreType[];
    }
  ): Promise<UserProfile | null> {
    const localUpdated = this.updatePreferences(email, prefs);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "preferences", ...prefs }),
      });
      if (res.ok) {
        const data = (await res.json()) as { profile?: UserProfile };
        if (data.profile) {
          const map = readMap();
          map[normalizeEmail(data.profile.email)] = data.profile;
          writeMap(map);
          return data.profile;
        }
      }
    } catch {
      // Fallback local
    }
    return localUpdated;
  },
};
