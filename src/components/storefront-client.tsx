"use client";

import * as React from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import {
  ChevronDown,
  LogOut,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product-card";
import { ProductModal } from "@/components/product-modal";
import { PreferencesModal } from "@/components/preferences-modal";
import { SITE_CONFIG } from "@/lib/config";
import { productStorage } from "@/lib/storage";
import { userStorage, type UserProfile } from "@/lib/users";
import { CATEGORIES, cn, getStoreLabel } from "@/lib/utils";
import type {
  CategoryType,
  FilterCategory,
  Product,
  SortOption,
  StoreType,
} from "@/lib/types";

type ActiveFilter = "Para você" | FilterCategory;

const BASE_FILTER_OPTIONS: FilterCategory[] = ["Todos", ...CATEGORIES];

function GoogleIcon() {
  return (
    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"
      />
    </svg>
  );
}

export function StorefrontClient() {
  const { data: session, status: sessionStatus } = useSession();

  const [products, setProducts] = React.useState<Product[]>([]);
  const [hydrated, setHydrated] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<ActiveFilter>("Todos");
  const [sort, setSort] = React.useState<SortOption>("recentes");
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(
    null
  );

  const [userProfile, setUserProfile] = React.useState<UserProfile | null>(null);
  const [prefsModalOpen, setPrefsModalOpen] = React.useState(false);
  const [isOnboarding, setIsOnboarding] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);

  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const userMenuRef = React.useRef<HTMLDivElement>(null);
  const syncedEmailRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    setProducts(productStorage.getActive());
    setHydrated(true);
  }, []);

  // Fluxo automático após login com Google: cadastra ou carrega preferências
  React.useEffect(() => {
    if (sessionStatus === "loading") return;

    const email = session?.user?.email;
    if (!email) {
      syncedEmailRef.current = null;
      setUserProfile(null);
      setCategory((prev) => (prev === "Para você" ? "Todos" : prev));
      return;
    }

    if (syncedEmailRef.current === email) return;
    syncedEmailRef.current = email;

    const { profile, isNew } = userStorage.ensureUser({
      email,
      name: session.user?.name,
      image: session.user?.image,
    });

    setUserProfile(profile);

    if (isNew) {
      setIsOnboarding(true);
      setPrefsModalOpen(true);
    } else if (
      profile.preferredCategories.length > 0 ||
      profile.preferredStores.length > 0
    ) {
      setCategory("Para você");
    }
  }, [session, sessionStatus]);

  // Atalho de teclado "/" para foco na busca
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Fecha menu do usuário ao clicar fora
  React.useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [userMenuOpen]);

  const hasSavedPreferences = Boolean(
    userProfile &&
      (userProfile.preferredCategories.length > 0 ||
        userProfile.preferredStores.length > 0)
  );

  const filterOptions: ActiveFilter[] = React.useMemo(() => {
    return hasSavedPreferences
      ? ["Para você", ...BASE_FILTER_OPTIONS]
      : BASE_FILTER_OPTIONS;
  }, [hasSavedPreferences]);

  const filteredProducts = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = products.filter((item) => {
      if (category === "Para você" && userProfile) {
        const matchesPrefCat =
          userProfile.preferredCategories.length === 0 ||
          userProfile.preferredCategories.includes(item.category);
        const matchesPrefStore =
          userProfile.preferredStores.length === 0 ||
          userProfile.preferredStores.includes(item.store);
        if (!matchesPrefCat || !matchesPrefStore) return false;
      } else if (category !== "Todos" && category !== "Para você") {
        if (item.category !== category) return false;
      }

      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        getStoreLabel(item.store).toLowerCase().includes(query)
      );
    });

    if (sort === "menor_preco") {
      return [...list].sort((a, b) => a.price - b.price);
    }

    return [...list].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [products, search, category, sort, userProfile]);

  const handleCtaClick = (product: Product) => {
    productStorage.incrementClick(product.id);
  };

  const handleSavePreferences = (prefs: {
    preferredCategories: CategoryType[];
    preferredStores: StoreType[];
  }) => {
    if (!userProfile) return;
    const updated = userStorage.updatePreferences(userProfile.email, prefs);
    if (!updated) return;

    setUserProfile(updated);
    setIsOnboarding(false);

    const hasAny =
      updated.preferredCategories.length > 0 ||
      updated.preferredStores.length > 0;
    setCategory(hasAny ? "Para você" : "Todos");
  };

  const firstName =
    userProfile?.name.split(" ")[0] ||
    session?.user?.name?.split(" ")[0] ||
    "Conta";

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA]">
      {/* Header fixo (60px) */}
      <header className="sticky top-0 z-30 h-[60px] border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2.5 px-4 sm:gap-3 sm:px-6">
          <Link
            href="/"
            className="shrink-0 font-price text-lg font-bold tracking-tight text-[#09090B]"
          >
            {SITE_CONFIG.brandName}
          </Link>

          {/* Busca centralizada com atalho / */}
          <div className="relative mx-auto w-full max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
              strokeWidth={1.75}
            />
            <Input
              ref={searchInputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar fone, mouse, SSD..."
              aria-label="Buscar ofertas"
              className="h-9 bg-[#FAFAFA] pl-9 pr-12 text-sm"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-[#71717A] hover:bg-[#E4E4E7] hover:text-[#09090B]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-[#E4E4E7] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#71717A] sm:inline-block">
                /
              </kbd>
            )}
          </div>

          {/* Ações à direita: Telegram + Login Google / Conta */}
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={SITE_CONFIG.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs font-medium text-[#09090B] transition-colors hover:bg-[#F4F4F5] sm:px-3"
              title="Grupo no Telegram"
            >
              <Send className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.75} />
              <span className="hidden lg:inline">Grupo no Telegram</span>
            </a>

            {sessionStatus === "loading" ? (
              <Skeleton className="h-9 w-24 rounded-lg" />
            ) : session?.user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs font-medium text-[#09090B] transition-colors hover:bg-[#F4F4F5]"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                >
                  {session.user.image ? (
                    <img
                      src={session.user.image}
                      alt={firstName}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#09090B] text-[10px] font-semibold text-white">
                      {firstName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[96px] truncate sm:inline">
                    {firstName}
                  </span>
                  <ChevronDown
                    className="h-3.5 w-3.5 text-[#71717A]"
                    strokeWidth={1.75}
                  />
                </button>

                {userMenuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 mt-1.5 w-52 overflow-hidden rounded-xl border border-[#E4E4E7] bg-white py-1 shadow-lg"
                  >
                    <div className="border-b border-[#F4F4F5] px-3 py-2">
                      <p className="truncate text-xs font-semibold text-[#09090B]">
                        {session.user.name || firstName}
                      </p>
                      <p className="truncate text-[11px] text-[#71717A]">
                        {session.user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setIsOnboarding(false);
                        setPrefsModalOpen(true);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-xs text-[#09090B] hover:bg-[#F4F4F5]"
                    >
                      <SlidersHorizontal
                        className="h-3.5 w-3.5 text-[#71717A]"
                        strokeWidth={1.75}
                      />
                      Minhas preferências
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        signOut({ callbackUrl: "/" });
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Sair
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => signIn("google")}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs font-medium text-[#09090B] transition-colors hover:bg-[#F4F4F5] sm:px-3"
              >
                <GoogleIcon />
                <span className="hidden sm:inline">Entrar com Google</span>
                <span className="sm:hidden">Entrar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero compacto */}
      <section className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-center px-4 py-5 sm:px-6 sm:py-6">
          <h1 className="text-xl font-bold tracking-tight text-[#09090B] sm:text-2xl">
            Curadoria diária de eletrônicos em oferta
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Achados verificados com preço direto na Amazon e no Mercado Livre.
          </p>
        </div>
      </section>

      {/* Barra de filtros sticky */}
      <div className="sticky top-[60px] z-20 border-b border-[#E4E4E7] bg-[#FAFAFA]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {filterOptions.map((option) => {
              const active = category === option;
              const isForYou = option === "Para você";
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setCategory(option)}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? isForYou
                        ? "border-[#059669] bg-[#059669] text-white"
                        : "border-[#09090B] bg-[#09090B] text-white"
                      : isForYou
                      ? "border-emerald-200 bg-[#ECFDF5] text-[#065F46] hover:border-[#059669]"
                      : "border-[#E4E4E7] bg-white text-[#71717A] hover:border-[#D4D4D8] hover:text-[#09090B]"
                  )}
                >
                  {isForYou ? (
                    <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                  ) : null}
                  {option}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs text-[#71717A]">
              {hydrated
                ? `${filteredProducts.length} ${
                    filteredProducts.length === 1 ? "oferta" : "ofertas"
                  }`
                : "Carregando..."}
            </span>
            <Select
              aria-label="Ordenar ofertas"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="h-8 text-xs"
            >
              <option value="recentes">Mais recentes</option>
              <option value="menor_preco">Menor preço</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Grid responsivo de ofertas */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {category === "Para você" && userProfile ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-[#ECFDF5] px-3.5 py-2 text-xs text-[#065F46]">
            <span>
              Mostrando ofertas pelas suas preferências
              {userProfile.preferredCategories.length > 0
                ? ` · ${userProfile.preferredCategories.join(", ")}`
                : ""}
              {userProfile.preferredStores.length > 0
                ? ` · ${userProfile.preferredStores
                    .map(getStoreLabel)
                    .join(", ")}`
                : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                setIsOnboarding(false);
                setPrefsModalOpen(true);
              }}
              className="cursor-pointer font-semibold underline hover:no-underline"
            >
              Editar preferências
            </button>
          </div>
        ) : null}

        {!hydrated ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#E4E4E7] bg-white p-4"
              >
                <Skeleton className="mb-3.5 aspect-square w-full" />
                <Skeleton className="mb-2 h-3 w-2/3" />
                <Skeleton className="mb-4 h-9 w-full" />
                <Skeleton className="mb-3 h-7 w-1/2" />
                <Skeleton className="h-11 w-full" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E4E7] bg-white px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#09090B]">
              Nenhuma oferta encontrada para esse filtro.
            </p>
            <p className="mt-1 text-xs text-[#71717A]">
              Tente limpar a busca ou selecionar outra categoria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("Todos");
              }}
              className="mt-4 cursor-pointer rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-medium text-[#09090B] hover:bg-[#F4F4F5]"
            >
              Ver todas as ofertas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={setSelectedProduct}
                onCtaClick={handleCtaClick}
              />
            ))}
          </div>
        )}
      </main>

      {/* Rodapé */}
      <footer className="mt-8 border-t border-[#E4E4E7] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-[#71717A] sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1">
            <p className="font-medium text-[#09090B]">
              {SITE_CONFIG.brandName} · Vitrine de Ofertas de Eletrônicos
            </p>
            <p>
              Participamos de programas de afiliados (Amazon e Mercado Livre).
              Preços e disponibilidade sujeitos a alteração nas lojas parceiras.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <a
              href={SITE_CONFIG.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#09090B] hover:text-[#059669]"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              Canal no Telegram
            </a>
            <Link href="/admin" className="hover:text-[#09090B]">
              Admin
            </Link>
          </div>
        </div>
      </footer>

      {/* Modal / Drawer de detalhes do produto */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onCtaClick={handleCtaClick}
      />

      {/* Modal de Onboarding / Preferências do usuário */}
      <PreferencesModal
        open={prefsModalOpen}
        onOpenChange={setPrefsModalOpen}
        profile={userProfile}
        isOnboarding={isOnboarding}
        onSave={handleSavePreferences}
      />
    </div>
  );
}
