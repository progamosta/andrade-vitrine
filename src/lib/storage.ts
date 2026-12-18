import type { Product, ProductInput } from "./types";

const STORAGE_KEY = "andrade_offers_v1";

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export const INITIAL_SEED_PRODUCTS: Product[] = [
  {
    id: "seed-1",
    title: "Fone de Ouvido Bluetooth Sony WH-CH720N Cancelamento de Ruído",
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=640&q=80",
    category: "Áudio",
    store: "amazon",
    price: 549.9,
    oldPrice: 799.0,
    affiliateUrl: "https://www.amazon.com.br/s?k=Sony+WH-CH720N",
    curatorNote: "Menor preço histórico com ANC ativo e bateria de até 35 horas.",
    active: true,
    clicks: 42,
    createdAt: hoursAgo(1),
    updatedAt: hoursAgo(1),
  },
  {
    id: "seed-2",
    title: "Mouse Sem Fio Logitech MX Master 3S 8000 DPI Silencioso",
    imageUrl:
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=640&q=80",
    category: "Periféricos",
    store: "mercadolivre",
    price: 489.0,
    oldPrice: 649.9,
    affiliateUrl: "https://lista.mercadolivre.com.br/logitech-mx-master-3s",
    curatorNote: "Scroll eletromagnético MagSpeed e conexão para até 3 dispositivos.",
    active: true,
    clicks: 31,
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
  },
  {
    id: "seed-3",
    title: "Teclado Mecânico Keychron K2 V2 Wireless Switch Brown ABNT/US",
    imageUrl:
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=640&q=80",
    category: "Periféricos",
    store: "amazon",
    price: 429.9,
    oldPrice: 579.0,
    affiliateUrl: "https://www.amazon.com.br/s?k=Keychron+K2",
    curatorNote: "Layout 75% compacto compatível com Windows e macOS via Bluetooth.",
    active: true,
    clicks: 27,
    createdAt: hoursAgo(4),
    updatedAt: hoursAgo(4),
  },
  {
    id: "seed-4",
    title: 'Monitor LG UltraGear 24" Full HD IPS 180Hz 1ms HDR10',
    imageUrl:
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=640&q=80",
    category: "Hardware",
    store: "mercadolivre",
    price: 879.0,
    oldPrice: 1199.0,
    affiliateUrl: "https://lista.mercadolivre.com.br/monitor-lg-ultragear-24",
    curatorNote: "Painel IPS com fidelidade de cores e taxa de 180Hz sem ghosting.",
    active: true,
    clicks: 54,
    createdAt: hoursAgo(5),
    updatedAt: hoursAgo(5),
  },
  {
    id: "seed-5",
    title: "SSD NVMe Kingston NV3 1TB M.2 2280 PCIe 4.0 Leitura 6000MB/s",
    imageUrl:
      "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=640&q=80",
    category: "Hardware",
    store: "amazon",
    price: 379.9,
    oldPrice: 489.9,
    affiliateUrl: "https://www.amazon.com.br/s?k=SSD+Kingston+NV3+1TB",
    curatorNote: "Excelente custo-benefício para upgrade de notebook ou PC desktop.",
    active: true,
    clicks: 63,
    createdAt: hoursAgo(7),
    updatedAt: hoursAgo(7),
  },
  {
    id: "seed-6",
    title: "Caixa de Som Bluetooth JBL Flip 6 À Prova D'Água IP67 30W",
    imageUrl:
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=640&q=80",
    category: "Áudio",
    store: "mercadolivre",
    price: 529.0,
    oldPrice: 699.0,
    affiliateUrl: "https://lista.mercadolivre.com.br/jbl-flip-6",
    curatorNote: "Graves limpos, 12h de bateria e envio Full no Mercado Livre.",
    active: true,
    clicks: 19,
    createdAt: hoursAgo(11),
    updatedAt: hoursAgo(11),
  },
  {
    id: "seed-7",
    title: "Smartphone Samsung Galaxy A55 5G 256GB 8GB RAM Tela AMOLED 120Hz",
    imageUrl:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=640&q=80",
    category: "Smartphones",
    store: "mercadolivre",
    price: 1799.0,
    oldPrice: 2399.0,
    affiliateUrl: "https://lista.mercadolivre.com.br/galaxy-a55-256gb",
    curatorNote: "Acabamento em alumínio, proteção IP67 e 4 anos de atualizações.",
    active: true,
    clicks: 78,
    createdAt: hoursAgo(14),
    updatedAt: hoursAgo(14),
  },
  {
    id: "seed-8",
    title: "Carregador Rápido UGREEN Nexode 65W GaN 3 Portas USB-C/USB-A",
    imageUrl:
      "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=640&q=80",
    category: "Acessórios",
    store: "amazon",
    price: 169.9,
    oldPrice: 239.9,
    affiliateUrl: "https://www.amazon.com.br/s?k=UGREEN+Nexode+65W",
    curatorNote: "Carrega notebook, celular e fone simultaneamente ocupando mínimo espaço.",
    active: true,
    clicks: 35,
    createdAt: hoursAgo(19),
    updatedAt: hoursAgo(19),
  },
];

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function writeAll(products: Product[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

/**
 * Camada de serviço isolada para facilitar futura migração para Supabase/Postgres.
 * Basta substituir as implementações internas mantendo as assinaturas.
 */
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
      return parsed;
    } catch {
      writeAll(INITIAL_SEED_PRODUCTS);
      return INITIAL_SEED_PRODUCTS;
    }
  },

  getActive(): Product[] {
    return this.getAll().filter((item) => item.active);
  },

  create(input: ProductInput): Product {
    const now = new Date().toISOString();
    const newProduct: Product = {
      ...input,
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      clicks: 0,
      createdAt: now,
      updatedAt: now,
    };
    const updated = [newProduct, ...this.getAll()];
    writeAll(updated);
    return newProduct;
  },

  update(id: string, patch: Partial<ProductInput>): Product | null {
    const all = this.getAll();
    let edited: Product | null = null;
    const updated = all.map((item) => {
      if (item.id !== id) return item;
      edited = {
        ...item,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return edited;
    });
    if (edited) writeAll(updated);
    return edited;
  },

  toggleActive(id: string, active: boolean): Product[] {
    const updated = this.getAll().map((item) =>
      item.id === id
        ? { ...item, active, updatedAt: new Date().toISOString() }
        : item
    );
    writeAll(updated);
    return updated;
  },

  incrementClick(id: string): Product[] {
    const updated = this.getAll().map((item) =>
      item.id === id ? { ...item, clicks: item.clicks + 1 } : item
    );
    writeAll(updated);
    return updated;
  },

  remove(id: string): Product[] {
    const updated = this.getAll().filter((item) => item.id !== id);
    writeAll(updated);
    return updated;
  },

  resetSeed(): Product[] {
    writeAll(INITIAL_SEED_PRODUCTS);
    return INITIAL_SEED_PRODUCTS;
  },
};
