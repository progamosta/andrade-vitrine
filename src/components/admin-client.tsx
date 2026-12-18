"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  ImageOff,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product-card";
import { SITE_CONFIG } from "@/lib/config";
import { productStorage } from "@/lib/storage";
import {
  CATEGORIES,
  detectStoreFromUrl,
  formatPrice,
  getStoreLabel,
  parseBrPrice,
} from "@/lib/utils";
import type {
  CategoryType,
  Product,
  ScrapeResult,
  StoreType,
} from "@/lib/types";

interface FormState {
  affiliateUrl: string;
  imageUrl: string;
  title: string;
  category: CategoryType;
  store: StoreType;
  price: string;
  oldPrice: string;
  curatorNote: string;
}

const EMPTY_FORM: FormState = {
  affiliateUrl: "",
  imageUrl: "",
  title: "",
  category: "Periféricos",
  store: "amazon",
  price: "",
  oldPrice: "",
  curatorNote: "",
};

export function AdminClient() {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  const [scrapeUrl, setScrapeUrl] = React.useState("");
  const [scraping, setScraping] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "info" | "error" | "success";
    text: string;
  } | null>(null);

  const [form, setForm] = React.useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [listFilter, setListFilter] = React.useState("");

  React.useEffect(() => {
    setProducts(productStorage.getAll());
    setHydrated(true);
  }, []);

  const handleScrape = async (event: React.FormEvent) => {
    event.preventDefault();
    const target = scrapeUrl.trim();
    if (!target) return;

    setScraping(true);
    setFeedback(null);

    const detectedLocally = detectStoreFromUrl(target);
    setForm((prev) => ({
      ...prev,
      affiliateUrl: target,
      store: detectedLocally ?? prev.store,
    }));

    try {
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      });

      const data = (await response.json()) as ScrapeResult & { error?: string };

      if (!response.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Não foi possível ler os dados do link.",
        });
        return;
      }

      setForm((prev) => ({
        ...prev,
        affiliateUrl: target,
        title: data.title || prev.title,
        imageUrl: data.imageUrl || prev.imageUrl,
        store: data.store || prev.store,
        price: data.price
          ? data.price.toFixed(2).replace(".", ",")
          : prev.price,
      }));

      if (data.warning) {
        setFeedback({ type: "info", text: data.warning });
      } else {
        setFeedback({
          type: "success",
          text: "Dados capturados. Revise e clique em Publicar oferta.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Erro de rede ao tentar buscar OpenGraph. Preencha manualmente.",
      });
    } finally {
      setScraping(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    const parsedPrice = parseBrPrice(form.price);
    const parsedOldPrice = form.oldPrice.trim()
      ? parseBrPrice(form.oldPrice)
      : undefined;

    if (!form.title.trim()) {
      setFeedback({ type: "error", text: "Informe o título do produto." });
      return;
    }
    if (!parsedPrice) {
      setFeedback({
        type: "error",
        text: "Informe um preço atual válido (ex.: 249,90).",
      });
      return;
    }
    if (!form.affiliateUrl.trim()) {
      setFeedback({
        type: "error",
        text: "Informe o link final de afiliado.",
      });
      return;
    }

    const payload = {
      title: form.title.trim(),
      imageUrl: form.imageUrl.trim(),
      category: form.category,
      store: form.store,
      price: parsedPrice,
      oldPrice: parsedOldPrice,
      affiliateUrl: form.affiliateUrl.trim(),
      curatorNote: form.curatorNote.trim() || undefined,
      active: true,
    };

    if (editingId) {
      productStorage.update(editingId, payload);
      setProducts(productStorage.getAll());
      setEditingId(null);
      setForm(EMPTY_FORM);
      setScrapeUrl("");
      setFeedback({ type: "success", text: "Oferta atualizada com sucesso." });
      return;
    }

    productStorage.create(payload);
    setProducts(productStorage.getAll());
    setForm(EMPTY_FORM);
    setScrapeUrl("");
    setFeedback({ type: "success", text: "Oferta publicada na vitrine." });
  };

  const handleEdit = (product: Product) => {
    setEditingId(product.id);
    setScrapeUrl(product.affiliateUrl);
    setForm({
      affiliateUrl: product.affiliateUrl,
      imageUrl: product.imageUrl,
      title: product.title,
      category: product.category,
      store: product.store,
      price: product.price.toFixed(2).replace(".", ","),
      oldPrice: product.oldPrice
        ? product.oldPrice.toFixed(2).replace(".", ",")
        : "",
      curatorNote: product.curatorNote || "",
    });
    setFeedback({
      type: "info",
      text: `Editando: ${product.title}`,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleActive = (id: string, checked: boolean) => {
    setProducts(productStorage.toggleActive(id, checked));
  };

  const handleDelete = (id: string) => {
    setProducts(productStorage.remove(id));
    if (editingId === id) {
      setEditingId(null);
      setForm(EMPTY_FORM);
    }
  };

  const previewProduct: Product = React.useMemo(
    () => ({
      id: editingId || "preview",
      title: form.title || "Nome do produto em oferta",
      imageUrl: form.imageUrl,
      category: form.category,
      store: form.store,
      price: parseBrPrice(form.price) ?? 0,
      oldPrice: form.oldPrice ? parseBrPrice(form.oldPrice) : undefined,
      affiliateUrl: form.affiliateUrl || "#",
      curatorNote: form.curatorNote || undefined,
      active: true,
      clicks: 0,
      createdAt: "",
      updatedAt: "",
    }),
    [editingId, form]
  );

  const filteredList = React.useMemo(() => {
    const query = listFilter.trim().toLowerCase();
    if (!query) return products;
    return products.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        getStoreLabel(item.store).toLowerCase().includes(query)
    );
  }, [products, listFilter]);

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Topbar Admin */}
      <header className="sticky top-0 z-30 h-[60px] border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#09090B]"
              aria-label="Voltar para vitrine"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            </Link>
            <div>
              <h1 className="text-base font-bold leading-tight text-[#09090B]">
                {SITE_CONFIG.brandName} · Painel Admin
              </h1>
              <p className="text-[11px] text-[#71717A]">
                Cole o link de afiliado, revise e publique
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 text-xs font-medium text-[#09090B] hover:bg-[#F4F4F5]"
          >
            <span>Ver vitrine</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Topo: Captura rápida */}
        <Card className="p-4 sm:p-5">
          <form
            onSubmit={handleScrape}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <Input
              value={scrapeUrl}
              onChange={(e) => setScrapeUrl(e.target.value)}
              placeholder="Cole o link de afiliado aqui... (Amazon ou Mercado Livre)"
              aria-label="Link de afiliado para captura"
              className="h-11 flex-1"
            />
            <Button
              type="submit"
              size="lg"
              disabled={scraping || !scrapeUrl.trim()}
              className="shrink-0"
            >
              <Search className="h-4 w-4" strokeWidth={1.75} />
              {scraping ? "Buscando..." : "Buscar dados"}
            </Button>
          </form>

          {feedback ? (
            <p
              className={
                feedback.type === "error"
                  ? "mt-2.5 text-xs font-medium text-red-600"
                  : feedback.type === "success"
                  ? "mt-2.5 text-xs font-medium text-[#059669]"
                  : "mt-2.5 text-xs text-[#71717A]"
              }
            >
              {feedback.text}
            </p>
          ) : null}
        </Card>

        {/* Meio: Formulário + Live Preview */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#09090B]">
                {editingId ? "Editar oferta" : "Dados da oferta"}
              </h2>
              {editingId ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                    setScrapeUrl("");
                    setFeedback(null);
                  }}
                >
                  Cancelar edição
                </Button>
              ) : null}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                  Título do produto
                </label>
                <Input
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Ex.: Fone Bluetooth Sony WH-CH720N"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                  URL da imagem
                </label>
                <Input
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, imageUrl: e.target.value }))
                  }
                  placeholder="https://..."
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                    Categoria
                  </label>
                  <Select
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        category: e.target.value as CategoryType,
                      }))
                    }
                    className="w-full"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                    Loja
                  </label>
                  <Select
                    value={form.store}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        store: e.target.value as StoreType,
                      }))
                    }
                    className="w-full"
                  >
                    <option value="amazon">Amazon</option>
                    <option value="mercadolivre">Mercado Livre</option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                    Preço atual (R$)
                  </label>
                  <Input
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    placeholder="249,90"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                    Preço antigo (opcional)
                  </label>
                  <Input
                    value={form.oldPrice}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, oldPrice: e.target.value }))
                    }
                    placeholder="349,90"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                  Link final de afiliado
                </label>
                <Input
                  value={form.affiliateUrl}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    const detected = detectStoreFromUrl(nextUrl);
                    setForm((prev) => ({
                      ...prev,
                      affiliateUrl: nextUrl,
                      store: detected ?? prev.store,
                    }));
                  }}
                  placeholder="https://amzn.to/... ou https://mercadolivre.com/sec/..."
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                  Nota curta do curador (opcional)
                </label>
                <Input
                  value={form.curatorNote}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      curatorNote: e.target.value,
                    }))
                  }
                  placeholder="Ex.: Menor preço dos últimos 90 dias com frete Prime."
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                    setScrapeUrl("");
                    setFeedback(null);
                  }}
                >
                  Limpar
                </Button>
                <Button type="submit">
                  <Plus className="h-4 w-4" strokeWidth={1.75} />
                  {editingId ? "Salvar alterações" : "Publicar oferta"}
                </Button>
              </div>
            </form>
          </Card>

          {/* Live Preview real do Card */}
          <div className="lg:col-span-5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#71717A]">
                Live Preview
              </span>
              <span className="text-[11px] text-[#71717A]">
                Idêntico ao card da vitrine
              </span>
            </div>

            {scraping ? (
              <Card className="mx-auto max-w-xs p-4">
                <Skeleton className="mb-3.5 aspect-square w-full" />
                <Skeleton className="mb-2 h-3 w-1/2" />
                <Skeleton className="mb-4 h-9 w-full" />
                <Skeleton className="mb-3 h-7 w-1/2" />
                <Skeleton className="h-11 w-full" />
              </Card>
            ) : (
              <div className="mx-auto max-w-xs">
                <ProductCard product={previewProduct} previewMode />
              </div>
            )}
          </div>
        </div>

        {/* Base: Lista de ofertas publicadas */}
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-[#E4E4E7] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#09090B]">
                Ofertas publicadas ({products.length})
              </h2>
              <p className="text-xs text-[#71717A]">
                Pause itens expirados ou edite preços rapidamente.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
                strokeWidth={1.75}
              />
              <Input
                value={listFilter}
                onChange={(e) => setListFilter(e.target.value)}
                placeholder="Filtrar lista..."
                className="h-9 pl-8 text-xs"
              />
            </div>
          </div>

          {!hydrated ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : filteredList.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#71717A]">
              Nenhuma oferta encontrada.
            </div>
          ) : (
            <>
              {/* Tabela Desktop */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wide text-[#71717A]">
                    <tr>
                      <th className="px-4 py-3">Produto</th>
                      <th className="px-4 py-3">Loja</th>
                      <th className="px-4 py-3">Preço</th>
                      <th className="px-4 py-3">Cliques</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    {filteredList.map((item) => (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-[#FAFAFA]"
                      >
                        <td className="max-w-md px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#F4F4F5] p-1">
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.title}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <ImageOff
                                  className="h-4 w-4 text-[#71717A]"
                                  strokeWidth={1.75}
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-[#09090B]">
                                {item.title}
                              </p>
                              <p className="text-xs text-[#71717A]">
                                {item.category}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#09090B]">
                          {getStoreLabel(item.store)}
                        </td>
                        <td className="font-price px-4 py-3 text-sm font-semibold text-[#09090B]">
                          {formatPrice(item.price)}
                        </td>
                        <td className="font-price px-4 py-3 text-xs text-[#71717A]">
                          {item.clicks}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={item.active}
                              onCheckedChange={(checked) =>
                                handleToggleActive(item.id, checked)
                              }
                              ariaLabel={`Alternar status de ${item.title}`}
                            />
                            <span className="text-xs text-[#71717A]">
                              {item.active ? "Ativo" : "Pausado"}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(item)}
                              aria-label="Editar oferta"
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                            <a
                              href={item.affiliateUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Abrir link externo"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#09090B] hover:bg-[#F4F4F5]"
                            >
                              <ExternalLink
                                className="h-4 w-4"
                                strokeWidth={1.75}
                              />
                            </a>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(item.id)}
                              aria-label="Excluir oferta"
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Cards horizontais Mobile */}
              <div className="divide-y divide-[#E4E4E7] md:hidden">
                {filteredList.map((item) => (
                  <div key={item.id} className="flex flex-col gap-3 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#F4F4F5] p-1">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <ImageOff
                            className="h-4 w-4 text-[#71717A]"
                            strokeWidth={1.75}
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-medium text-[#09090B]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#71717A]">
                          {getStoreLabel(item.store)} ·{" "}
                          <span className="font-price font-semibold text-[#09090B]">
                            {formatPrice(item.price)}
                          </span>{" "}
                          · {item.clicks} cliques
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={item.active}
                          onCheckedChange={(checked) =>
                            handleToggleActive(item.id, checked)
                          }
                        />
                        <span className="text-xs text-[#71717A]">
                          {item.active ? "Ativo" : "Pausado"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(item)}
                          aria-label="Editar oferta"
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.75} />
                        </Button>
                        <a
                          href={item.affiliateUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Abrir link"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#09090B] hover:bg-[#F4F4F5]"
                        >
                          <ExternalLink
                            className="h-4 w-4"
                            strokeWidth={1.75}
                          />
                        </a>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(item.id)}
                          aria-label="Excluir oferta"
                          className="text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
