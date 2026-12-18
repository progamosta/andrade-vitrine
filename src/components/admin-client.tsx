"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  ImageOff,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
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
  MAX_REVIEWS,
  detectStoreFromUrl,
  formatPrice,
  getStoreLabel,
  parseBrPrice,
} from "@/lib/utils";
import type {
  CategoryType,
  Product,
  ProductReview,
  ScrapeResult,
  StoreType,
} from "@/lib/types";

interface FormState {
  affiliateUrl: string;
  imageUrl: string;
  extraImages: string;
  videoUrl: string;
  title: string;
  description: string;
  category: CategoryType;
  store: StoreType;
  price: string;
  oldPrice: string;
  rating: string;
  reviewCount: string;
  curatorNote: string;
  reviews: ProductReview[];
}

const EMPTY_FORM: FormState = {
  affiliateUrl: "",
  imageUrl: "",
  extraImages: "",
  videoUrl: "",
  title: "",
  description: "",
  category: "Periféricos",
  store: "amazon",
  price: "",
  oldPrice: "",
  rating: "",
  reviewCount: "",
  curatorNote: "",
  reviews: [],
};

export function AdminClient() {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  const [scrapeUrl, setScrapeUrl] = React.useState("");
  const [scraping, setScraping] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [refreshingId, setRefreshingId] = React.useState<string | null>(null);
  const [scrapeWarnings, setScrapeWarnings] = React.useState<string[]>([]);
  const [feedback, setFeedback] = React.useState<{
    type: "info" | "error" | "success";
    text: string;
  } | null>(null);

  const [form, setForm] = React.useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [listFilter, setListFilter] = React.useState("");

  // Mini-form para adicionar avaliação manual
  const [newRevAuthor, setNewRevAuthor] = React.useState("");
  const [newRevRating, setNewRevRating] = React.useState("5");
  const [newRevComment, setNewRevComment] = React.useState("");
  const [newRevPhotos, setNewRevPhotos] = React.useState("");

  React.useEffect(() => {
    setProducts(productStorage.getAll());
    setHydrated(true);

    void productStorage.syncAllAdmin().then((fresh) => {
      setProducts(fresh);
    });
  }, []);

  const buildImagesList = (mainUrl: string, extraText: string): string[] => {
    const extras = extraText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const combined = [mainUrl.trim(), ...extras].filter(Boolean);
    return Array.from(new Set(combined));
  };

  const handleScrape = async (event: React.FormEvent) => {
    event.preventDefault();
    const target = scrapeUrl.trim();
    if (!target) return;

    setScraping(true);
    setFeedback(null);
    setScrapeWarnings([]);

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

      const scrapedImages = data.images ?? (data.imageUrl ? [data.imageUrl] : []);
      const [firstImg, ...otherImgs] = scrapedImages;

      setForm((prev) => ({
        ...prev,
        affiliateUrl: target,
        title: data.title || prev.title,
        imageUrl: firstImg || prev.imageUrl,
        extraImages:
          otherImgs.length > 0 ? otherImgs.join("\n") : prev.extraImages,
        videoUrl: data.videoUrl || prev.videoUrl,
        description: data.description || prev.description,
        store: data.store || prev.store,
        price: data.price
          ? data.price.toFixed(2).replace(".", ",")
          : prev.price,
        oldPrice: data.oldPrice
          ? data.oldPrice.toFixed(2).replace(".", ",")
          : prev.oldPrice,
        rating: data.rating ? String(data.rating) : prev.rating,
        reviewCount: data.reviewCount
          ? String(data.reviewCount)
          : prev.reviewCount,
        reviews:
          data.reviews && data.reviews.length > 0 ? data.reviews : prev.reviews,
      }));

      const warningsList =
        data.warnings && data.warnings.length > 0
          ? data.warnings
          : data.warning
          ? [data.warning]
          : [];
      setScrapeWarnings(warningsList);

      if (warningsList.length > 0) {
        setFeedback({
          type: "info",
          text: "Captura concluída com observações. Revise os campos abaixo antes de publicar.",
        });
      } else {
        setFeedback({
          type: "success",
          text: "Dados capturados com sucesso! Revise e clique em Publicar oferta.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Erro de rede ao tentar buscar dados. Preencha manualmente.",
      });
    } finally {
      setScraping(false);
    }
  };

  const handleAddReview = () => {
    if (!newRevComment.trim()) return;
    if (form.reviews.length >= MAX_REVIEWS) {
      setFeedback({
        type: "info",
        text: `Limite de ${MAX_REVIEWS} avaliações por produto atingido.`,
      });
      return;
    }
    const parsedRating = Math.min(
      5,
      Math.max(1, Number.parseInt(newRevRating, 10) || 5)
    );
    const photos = newRevPhotos
      .split(/[\s,]+/)
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\//i.test(u))
      .slice(0, 4);
    const review: ProductReview = {
      author: newRevAuthor.trim() || "Comprador verificado",
      rating: parsedRating,
      comment: newRevComment.trim(),
      date: "recente",
      photos: photos.length > 0 ? photos : undefined,
    };
    setForm((prev) => ({
      ...prev,
      reviews: [review, ...prev.reviews].slice(0, MAX_REVIEWS),
    }));
    setNewRevAuthor("");
    setNewRevComment("");
    setNewRevPhotos("");
    setNewRevRating("5");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFeedback(null);

    const parsedPrice = parseBrPrice(form.price);
    const parsedOldPrice = form.oldPrice.trim()
      ? parseBrPrice(form.oldPrice)
      : undefined;
    const parsedRatingRaw = Number.parseFloat(form.rating.replace(",", "."));
    const parsedRating =
      Number.isFinite(parsedRatingRaw) &&
      parsedRatingRaw >= 0 &&
      parsedRatingRaw <= 5
        ? Number(parsedRatingRaw.toFixed(1))
        : undefined;
    const parsedReviewCountRaw = Number.parseInt(form.reviewCount, 10);
    const parsedReviewCount =
      Number.isFinite(parsedReviewCountRaw) && parsedReviewCountRaw >= 0
        ? parsedReviewCountRaw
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
    if (parsedOldPrice && parsedOldPrice <= parsedPrice) {
      setFeedback({
        type: "error",
        text: "O preço antigo deve ser maior que o preço atual.",
      });
      return;
    }
    if (!/^https?:\/\/.+/i.test(form.affiliateUrl.trim())) {
      setFeedback({
        type: "error",
        text: "Informe um link final de afiliado válido (começando com http:// ou https://).",
      });
      return;
    }

    const images = buildImagesList(form.imageUrl, form.extraImages);
    const invalidImage = images.find((u) => !/^https?:\/\/.+/i.test(u));
    if (invalidImage) {
      setFeedback({
        type: "error",
        text: "Todas as URLs de imagem devem começar com http:// ou https://.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        imageUrl: images[0] || "",
        images,
        videoUrl: form.videoUrl.trim() || undefined,
        description: form.description.trim() || form.curatorNote.trim() || "",
        category: form.category,
        store: form.store,
        price: parsedPrice,
        oldPrice: parsedOldPrice,
        rating: parsedRating,
        reviewCount: parsedReviewCount,
        reviews: form.reviews,
        affiliateUrl: form.affiliateUrl.trim(),
        curatorNote: form.curatorNote.trim() || undefined,
        active: true,
      };

      if (editingId) {
        await productStorage.update(editingId, payload);
        setProducts(productStorage.getAll());
        setEditingId(null);
        setForm(EMPTY_FORM);
        setScrapeUrl("");
        setScrapeWarnings([]);
        setFeedback({ type: "success", text: "Oferta atualizada com sucesso." });
        return;
      }

      await productStorage.create(payload);
      setProducts(productStorage.getAll());
      setForm(EMPTY_FORM);
      setScrapeUrl("");
      setScrapeWarnings([]);
      setFeedback({ type: "success", text: "Oferta publicada na vitrine." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingId(product.id);
    setScrapeUrl(product.affiliateUrl);
    const [firstImg, ...otherImgs] =
      product.images.length > 0
        ? product.images
        : product.imageUrl
        ? [product.imageUrl]
        : [];
    setForm({
      affiliateUrl: product.affiliateUrl,
      imageUrl: firstImg || "",
      extraImages: otherImgs.join("\n"),
      videoUrl: product.videoUrl || "",
      title: product.title,
      description: product.description || "",
      category: product.category,
      store: product.store,
      price: product.price.toFixed(2).replace(".", ","),
      oldPrice: product.oldPrice
        ? product.oldPrice.toFixed(2).replace(".", ",")
        : "",
      rating: product.rating !== undefined ? String(product.rating) : "",
      reviewCount:
        product.reviewCount !== undefined ? String(product.reviewCount) : "",
      curatorNote: product.curatorNote || "",
      reviews: product.reviews || [],
    });
    setFeedback({
      type: "info",
      text: `Editando: ${product.title}`,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleActive = async (id: string, checked: boolean) => {
    const updated = await productStorage.toggleActive(id, checked);
    setProducts(updated);
  };

  const handleDelete = async (id: string) => {
    const updated = await productStorage.remove(id);
    setProducts(updated);
    if (editingId === id) {
      setEditingId(null);
      setForm(EMPTY_FORM);
    }
  };

  const handleRefreshPrice = async (item: Product) => {
    if (refreshingId) return;
    setRefreshingId(item.id);
    setFeedback(null);
    setScrapeWarnings([]);
    try {
      const res = await fetch("/api/refresh-price", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: item.id, url: item.affiliateUrl }),
      });
      const data = (await res.json()) as {
        updated?: boolean;
        product?: Product;
        price?: number;
        warnings?: string[];
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Falha ao atualizar preço.",
        });
        return;
      }
      if (data.updated && data.price) {
        await productStorage.syncAllAdmin();
        setProducts(productStorage.getAll());
        setFeedback({
          type: "success",
          text: `Preço de "${item.title}" atualizado para ${formatPrice(data.price)}.`,
        });
      } else {
        setScrapeWarnings(data.warnings ?? []);
        setFeedback({
          type: "info",
          text: "A loja não retornou o preço atualizado automaticamente. Edite manualmente se precisar.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Erro de rede ao consultar preço atual.",
      });
    } finally {
      setRefreshingId(null);
    }
  };

  const previewProduct: Product = React.useMemo(() => {
    const images = buildImagesList(form.imageUrl, form.extraImages);
    const parsedRating = Number.parseFloat(form.rating.replace(",", "."));
    const parsedCount = Number.parseInt(form.reviewCount, 10);
    return {
      id: editingId || "preview",
      title: form.title || "Nome do produto em oferta",
      imageUrl: images[0] || "",
      images,
      videoUrl: form.videoUrl || undefined,
      description: form.description || "",
      category: form.category,
      store: form.store,
      price: parseBrPrice(form.price) ?? 0,
      oldPrice: form.oldPrice ? parseBrPrice(form.oldPrice) : undefined,
      rating:
        Number.isFinite(parsedRating) && parsedRating >= 0 && parsedRating <= 5
          ? parsedRating
          : undefined,
      reviewCount:
        Number.isFinite(parsedCount) && parsedCount >= 0
          ? parsedCount
          : undefined,
      reviews: form.reviews,
      affiliateUrl: form.affiliateUrl || "#",
      curatorNote: form.curatorNote || undefined,
      active: true,
      clicks: 0,
      createdAt: "",
      updatedAt: "",
    };
  }, [editingId, form]);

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
    <div className="min-h-screen bg-[#F5F5F5]">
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
                Cole o link de afiliado, revise galeria/avaliações e publique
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

          {scrapeWarnings.length > 0 ? (
            <ul className="mt-2.5 space-y-1 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
              {scrapeWarnings.map((warn, idx) => (
                <li key={idx}>• {warn}</li>
              ))}
            </ul>
          ) : null}
        </Card>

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

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                    URL da foto principal
                  </label>
                  <Input
                    value={form.imageUrl}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, imageUrl: e.target.value }))
                    }
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                    URL de vídeo (opcional)
                  </label>
                  <Input
                    value={form.videoUrl}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, videoUrl: e.target.value }))
                    }
                    placeholder="YouTube ou link .mp4"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                  Fotos adicionais da galeria (1 URL por linha, opcional)
                </label>
                <textarea
                  rows={2}
                  value={form.extraImages}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      extraImages: e.target.value,
                    }))
                  }
                  placeholder={"https://.../foto-2.jpg\nhttps://.../foto-3.jpg"}
                  className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#09090B] placeholder:text-[#71717A] focus-visible:border-[#09090B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]/10"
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

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
                    Preço antigo
                  </label>
                  <Input
                    value={form.oldPrice}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, oldPrice: e.target.value }))
                    }
                    placeholder="349,90"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                    Nota (0 a 5)
                  </label>
                  <Input
                    value={form.rating}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, rating: e.target.value }))
                    }
                    placeholder="4.8"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                    Qtd. avaliações
                  </label>
                  <Input
                    value={form.reviewCount}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        reviewCount: e.target.value,
                      }))
                    }
                    placeholder="320"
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

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#09090B]">
                  Descrição completa do produto
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Detalhes técnicos, diferenciais, autonomia de bateria, compatibilidade..."
                  className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#09090B] placeholder:text-[#71717A] focus-visible:border-[#09090B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]/10"
                />
              </div>

              {/* Editor leve de avaliações */}
              <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3.5">
                <p className="mb-2 text-xs font-semibold text-[#09090B]">
                  Avaliações de compradores ({form.reviews.length})
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <Input
                    value={newRevAuthor}
                    onChange={(e) => setNewRevAuthor(e.target.value)}
                    placeholder="Nome (ex.: Lucas M.)"
                    className="h-9 text-xs sm:col-span-4"
                  />
                  <Select
                    value={newRevRating}
                    onChange={(e) => setNewRevRating(e.target.value)}
                    className="h-9 text-xs sm:col-span-3"
                  >
                    <option value="5">5 estrelas</option>
                    <option value="4">4 estrelas</option>
                    <option value="3">3 estrelas</option>
                    <option value="2">2 estrelas</option>
                    <option value="1">1 estrela</option>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddReview}
                    className="h-9 sm:col-span-5"
                  >
                    Adicionar avaliação
                  </Button>
                </div>
                <Input
                  value={newRevComment}
                  onChange={(e) => setNewRevComment(e.target.value)}
                  placeholder="Comentário do comprador..."
                  className="mt-2 h-9 text-xs"
                />
                <Input
                  value={newRevPhotos}
                  onChange={(e) => setNewRevPhotos(e.target.value)}
                  placeholder="URLs das fotos da avaliação (opcional, separadas por vírgula ou espaço)"
                  className="mt-2 h-9 text-xs"
                />

                {form.reviews.length > 0 ? (
                  <ul className="mt-3 space-y-1.5">
                    {form.reviews.map((rev, idx) => (
                      <li
                        key={idx}
                        className="flex items-start justify-between gap-2 rounded-md border border-[#E4E4E7] bg-white px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-[#09090B]">
                            {rev.author}
                          </span>{" "}
                          <span className="inline-flex items-center gap-0.5 text-amber-500">
                            <Star
                              className="h-3 w-3 fill-amber-500"
                              strokeWidth={1.75}
                            />
                            {rev.rating}
                          </span>
                          {rev.photos && rev.photos.length > 0 ? (
                            <span className="ml-2 text-[11px] text-[#059669]">
                              · {rev.photos.length}{" "}
                              {rev.photos.length === 1 ? "foto" : "fotos"}
                            </span>
                          ) : null}
                          <p className="mt-0.5 text-[#71717A]">{rev.comment}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              reviews: prev.reviews.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remover avaliação"
                          className="cursor-pointer p-1 text-[#71717A] hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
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
                <Button type="submit" disabled={submitting}>
                  <Plus className="h-4 w-4" strokeWidth={1.75} />
                  {submitting
                    ? "Salvando..."
                    : editingId
                    ? "Salvar alterações"
                    : "Publicar oferta"}
                </Button>
              </div>
            </form>
          </Card>

          <div className="lg:col-span-5">
            <div className="sticky top-[76px]">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#09090B]">
                  Live Preview
                </span>
                <span className="text-[11px] text-[#71717A]">
                  {previewProduct.images.length}{" "}
                  {previewProduct.images.length === 1 ? "foto" : "fotos"}
                  {previewProduct.videoUrl ? " · vídeo" : ""}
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
        </div>

        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-[#E4E4E7] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#09090B]">
                Ofertas publicadas ({products.length})
              </h2>
              <p className="text-xs text-[#71717A]">
                Pause itens expirados ou edite preços e galeria rapidamente.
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
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] font-semibold text-[#71717A]">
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
                              <Link
                                href={`/produto/${item.id}`}
                                className="block truncate font-medium text-[#09090B] hover:underline"
                              >
                                {item.title}
                              </Link>
                              <p className="text-xs text-[#71717A]">
                                {item.category} · {item.images.length}{" "}
                                {item.images.length === 1 ? "foto" : "fotos"}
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
                              onClick={() => handleRefreshPrice(item)}
                              disabled={refreshingId === item.id}
                              aria-label="Atualizar preço"
                              title="Atualizar preço na loja"
                            >
                              <RefreshCw
                                className={
                                  refreshingId === item.id
                                    ? "h-4 w-4 animate-spin text-[#059669]"
                                    : "h-4 w-4"
                                }
                                strokeWidth={1.75}
                              />
                            </Button>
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
                        <Link
                          href={`/produto/${item.id}`}
                          className="line-clamp-2 text-sm font-medium text-[#09090B] hover:underline"
                        >
                          {item.title}
                        </Link>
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
                          onClick={() => handleRefreshPrice(item)}
                          disabled={refreshingId === item.id}
                          aria-label="Atualizar preço"
                        >
                          <RefreshCw
                            className={
                              refreshingId === item.id
                                ? "h-4 w-4 animate-spin text-[#059669]"
                                : "h-4 w-4"
                            }
                            strokeWidth={1.75}
                          />
                        </Button>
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
