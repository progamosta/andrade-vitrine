"use client";

import * as React from "react";
import Link from "next/link";
import { Search, Send, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product-card";
import { ProductModal } from "@/components/product-modal";
import { SITE_CONFIG } from "@/lib/config";
import { productStorage } from "@/lib/storage";
import { CATEGORIES, cn } from "@/lib/utils";
import type { FilterCategory, Product, SortOption } from "@/lib/types";

const FILTER_OPTIONS: FilterCategory[] = ["Todos", ...CATEGORIES];

export function StorefrontClient() {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [hydrated, setHydrated] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<FilterCategory>("Todos");
  const [sort, setSort] = React.useState<SortOption>("recentes");
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(
    null
  );

  const searchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setProducts(productStorage.getActive());
    setHydrated(true);
  }, []);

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

  const filteredProducts = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = products.filter((item) => {
      const matchesCategory =
        category === "Todos" || item.category === category;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.store === "amazon" ? "amazon" : "mercado livre").includes(query)
      );
    });

    if (sort === "menor_preco") {
      return [...list].sort((a, b) => a.price - b.price);
    }

    return [...list].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [products, search, category, sort]);

  const handleCtaClick = (product: Product) => {
    productStorage.incrementClick(product.id);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA]">
      {/* Header fixo (60px) */}
      <header className="sticky top-0 z-30 h-[60px] border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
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

          {/* Botão discreto Grupo no Telegram */}
          <a
            href={SITE_CONFIG.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 text-xs font-medium text-[#09090B] transition-colors hover:bg-[#F4F4F5]"
          >
            <Send className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.75} />
            <span className="hidden sm:inline">Grupo no Telegram</span>
            <span className="sm:hidden">Telegram</span>
          </a>
        </div>
      </header>

      {/* Hero compacto (máx. 120px) */}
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
            {FILTER_OPTIONS.map((option) => {
              const active = category === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setCategory(option)}
                  className={cn(
                    "shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-[#09090B] bg-[#09090B] text-white"
                      : "border-[#E4E4E7] bg-white text-[#71717A] hover:border-[#D4D4D8] hover:text-[#09090B]"
                  )}
                >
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
              Limpar filtros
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

      {/* Modal / Drawer de detalhes */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onCtaClick={handleCtaClick}
      />
    </div>
  );
}
