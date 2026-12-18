"use client";

import * as React from "react";
import { Check, SlidersHorizontal } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CATEGORIES, cn, getStoreLabel } from "@/lib/utils";
import type { CategoryType, StoreType } from "@/lib/types";
import type { UserProfile } from "@/lib/users";

const STORES: StoreType[] = ["amazon", "mercadolivre"];

interface PreferencesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: UserProfile | null;
  isOnboarding?: boolean;
  onSave: (prefs: {
    preferredCategories: CategoryType[];
    preferredStores: StoreType[];
  }) => void;
}

export function PreferencesModal({
  open,
  onOpenChange,
  profile,
  isOnboarding = false,
  onSave,
}: PreferencesModalProps) {
  const [selectedCategories, setSelectedCategories] = React.useState<
    CategoryType[]
  >([]);
  const [selectedStores, setSelectedStores] = React.useState<StoreType[]>([]);

  React.useEffect(() => {
    if (!open || !profile) return;
    setSelectedCategories(profile.preferredCategories);
    setSelectedStores(profile.preferredStores);
  }, [open, profile]);

  const toggleCategory = (cat: CategoryType) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const toggleStore = (store: StoreType) => {
    setSelectedStores((prev) =>
      prev.includes(store)
        ? prev.filter((item) => item !== store)
        : [...prev, store]
    );
  };

  const handleSave = () => {
    onSave({
      preferredCategories: selectedCategories,
      preferredStores: selectedStores,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-lg">
      <div className="space-y-5 pr-2">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#059669]">
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#09090B]">
              {isOnboarding
                ? `Bem-vindo, ${profile?.name.split(" ")[0] || ""}!`
                : "Minhas preferências"}
            </h2>
            <p className="mt-0.5 text-xs text-[#71717A]">
              {isOnboarding
                ? "Cadastro concluído automaticamente. Escolha o que você quer ver primeiro na vitrine."
                : "Personalize categorias e lojas para filtrar automaticamente a vitrine."}
            </p>
          </div>
        </div>

        {/* Categorias preferidas */}
        <div>
          <p className="mb-2 text-xs font-semibold text-[#09090B]">
            Categorias de interesse
          </p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                      : "border-[#E4E4E7] bg-white text-[#71717A] hover:border-[#D4D4D8] hover:text-[#09090B]"
                  )}
                >
                  {active ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  ) : null}
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lojas preferidas */}
        <div>
          <p className="mb-2 text-xs font-semibold text-[#09090B]">
            Lojas preferidas
          </p>
          <div className="flex flex-wrap gap-2">
            {STORES.map((store) => {
              const active = selectedStores.includes(store);
              return (
                <button
                  key={store}
                  type="button"
                  onClick={() => toggleStore(store)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                      : "border-[#E4E4E7] bg-white text-[#71717A] hover:border-[#D4D4D8] hover:text-[#09090B]"
                  )}
                >
                  {active ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  ) : null}
                  {getStoreLabel(store)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#F4F4F5] pt-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelectedCategories([]);
              setSelectedStores([]);
            }}
          >
            Limpar seleção
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Agora não
            </Button>
            <Button size="sm" onClick={handleSave}>
              Salvar preferências
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
