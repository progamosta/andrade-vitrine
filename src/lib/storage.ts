import type { Product, ProductInput } from "./types";
import { MAX_REVIEWS, toHighResImageUrl } from "./utils";

const STORAGE_KEY = "andrade_offers_v1";

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export const INITIAL_SEED_PRODUCTS: Product[] = [
  {
    id: "seed-1",
    title: "Fone de Ouvido Bluetooth Sony WH-CH720N Cancelamento de Ruído",
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=900&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=9No-FiEInLA",
    description:
      "O Sony WH-CH720N combina cancelamento de ruído ativo com o processador integrado V1 da Sony, oferecendo áudio limpo e equilibrado em um corpo ultraleve de apenas 192g.\n\nCom até 35 horas de autonomia com ANC ligado, conexão multiponto para alternar entre notebook e celular e tecnologia DSEE que restaura detalhes de músicas comprimidas, é um dos melhores custos-benefícios da categoria.",
    category: "Áudio",
    store: "amazon",
    price: 549.9,
    oldPrice: 799.0,
    rating: 4.8,
    reviewCount: 1248,
    reviews: [
      {
        author: "Rafael M.",
        rating: 5,
        date: "há 3 dias",
        comment:
          "Muito leve para usar o dia todo no trabalho. O cancelamento de ruído segura bem barulho de escritório e ar-condicionado.",
        photos: [
          "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=900&q=80",
        ],
      },
      {
        author: "Camila S.",
        rating: 5,
        date: "há 1 semana",
        comment:
          "Bateria dura tranquilamente a semana inteira. Conexão multiponto com Mac e iPhone funciona sem engasgos.",
        photos: [
          "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=900&q=80",
        ],
      },
      {
        author: "Lucas P.",
        rating: 4,
        date: "há 2 semanas",
        comment:
          "Som muito equilibrado após ajustar o equalizador no app da Sony. Só senti falta de um case rígido incluso.",
      },
      {
        author: "Mariana C.",
        rating: 5,
        date: "há 3 semanas",
        comment:
          "Conforto absurdo nas almofadas, uso 6 horas seguidas em reuniões sem apertar a orelha.",
      },
    ],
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
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1586349906319-48d20e9d17e5?auto=format&fit=crop&w=900&q=80",
    ],
    description:
      "Referência absoluta em produtividade, o Logitech MX Master 3S traz cliques 90% mais silenciosos, sensor óptico Darkfield de 8000 DPI que rastreia até em vidro e roda eletromagnética MagSpeed capaz de rolar 1.000 linhas por segundo.\n\nPareia com até 3 computadores via Bluetooth ou receptor Logi Bolt incluso e recarrega via USB-C com autonomia de até 70 dias.",
    category: "Periféricos",
    store: "mercadolivre",
    price: 489.0,
    oldPrice: 649.9,
    rating: 4.9,
    reviewCount: 894,
    reviews: [
      {
        author: "Thiago R.",
        rating: 5,
        date: "há 2 dias",
        comment:
          "Melhor upgrade de setup que já fiz. O scroll lateral no Excel e na timeline de vídeo muda completamente o fluxo.",
      },
      {
        author: "Beatriz L.",
        rating: 5,
        date: "há 6 dias",
        comment:
          "Cliques super silenciosos e encaixe ergonômico excelente. Chegou no dia seguinte pelo Full.",
      },
    ],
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
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=900&q=80",
    ],
    description:
      "Teclado mecânico compacto 75% (84 teclas) com switches Gateron Brown táteis e silenciosos, ideal para programação e digitação prolongada.\n\nFunciona sem fio via Bluetooth 5.1 em até 3 aparelhos ou com cabo USB-C trançado, acompanha keycaps extras para Windows e macOS e possui bateria interna de 4000mAh.",
    category: "Periféricos",
    store: "amazon",
    price: 429.9,
    oldPrice: 579.0,
    rating: 4.7,
    reviewCount: 412,
    reviews: [
      {
        author: "Gabriel F.",
        rating: 5,
        date: "há 5 dias",
        comment:
          "Construção muito sólida e ótimo feedback tátil sem fazer barulho excessivo em chamadas.",
      },
      {
        author: "Marina A.",
        rating: 4,
        date: "há 2 semanas",
        comment:
          "Recomendo usar com apoio de pulso por ser um pouco alto, mas a digitação é impecável.",
      },
    ],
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
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1585792180666-f7347c490ee2?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1547119957-637f8679db1e?auto=format&fit=crop&w=900&q=80",
    ],
    description:
      "Monitor gamer e produtivo de 24 polegadas com painel IPS de alta fidelidade (99% sRGB), taxa de atualização de 180Hz e tempo de resposta real de 1ms (GtG).\n\nCompatível com NVIDIA G-SYNC e AMD FreeSync, bordas ultrafinas em 3 lados e suporte ao padrão VESA 100x100 para braço articulado.",
    category: "Hardware",
    store: "mercadolivre",
    price: 879.0,
    oldPrice: 1199.0,
    rating: 4.8,
    reviewCount: 635,
    reviews: [
      {
        author: "Pedro H.",
        rating: 5,
        date: "há 1 dia",
        comment:
          "Zero dead pixel, cores vivas e 180Hz fluidos tanto no Valorant quanto no uso diário.",
      },
      {
        author: "Daniel C.",
        rating: 5,
        date: "há 4 dias",
        comment:
          "Melhor monitor 24 IPS nessa faixa de preço. Coloquei num suporte articulado e ficou perfeito.",
      },
    ],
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
      "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=900&q=80",
    ],
    description:
      "O Kingston NV3 PCIe 4.0 NVMe entrega velocidades de leitura de até 6.000 MB/s e gravação de até 4.000 MB/s em formato M.2 2280 de face única, ideal para notebooks finos e desktops.\n\nMenor consumo energético e menor aquecimento para acelerar inicialização do sistema, jogos pesados e projetos de vídeo.",
    category: "Hardware",
    store: "amazon",
    price: 379.9,
    oldPrice: 489.9,
    rating: 4.9,
    reviewCount: 1520,
    reviews: [
      {
        author: "André V.",
        rating: 5,
        date: "há 3 dias",
        comment:
          "Bateu 5900 MB/s no CrystalDiskMark logo após instalar. Original e lacrado.",
      },
      {
        author: "Felipe G.",
        rating: 5,
        date: "há 1 semana",
        comment:
          "Deu vida nova ao meu notebook. Instalação simples e temperatura muito estável.",
      },
    ],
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
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=900&q=80",
    ],
    description:
      "Sistema de alto-falantes de 2 vias (woofer racetrack + tweeter dedicado + radiadores passivos duplos) entregando 30W RMS de som encorpado e portátil.\n\nCertificação IP67 contra água e poeira, até 12 horas de reprodução contínua e recurso PartyBoost para parear várias caixas JBL.",
    category: "Áudio",
    store: "mercadolivre",
    price: 529.0,
    oldPrice: 699.0,
    rating: 4.8,
    reviewCount: 2140,
    reviews: [
      {
        author: "Juliana T.",
        rating: 5,
        date: "há 2 dias",
        comment:
          "Som surpreendentemente alto e limpo para o tamanho. Levei para a praia e resistiu perfeitamente.",
      },
    ],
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
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1565849904461-04a58ad377e0?auto=format&fit=crop&w=900&q=80",
    ],
    description:
      "Intermediário premium com estrutura em alumínio escovado, vidro Gorilla Glass Victus+, tela Super AMOLED 6.6\" 120Hz e resistência à água e poeira IP67.\n\nCâmera tripla de 50MP com estabilização óptica (OIS), bateria de 5000mAh e garantia de 4 atualizações do Android.",
    category: "Smartphones",
    store: "mercadolivre",
    price: 1799.0,
    oldPrice: 2399.0,
    rating: 4.8,
    reviewCount: 3410,
    reviews: [
      {
        author: "Bruno K.",
        rating: 5,
        date: "há 4 dias",
        comment:
          "Acabamento parece de topo de linha. Câmera noturna e tela 120Hz são excelentes pelo valor.",
        photos: [
          "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=80",
        ],
      },
      {
        author: "Fernanda M.",
        rating: 5,
        date: "há 1 semana",
        comment:
          "Bateria aguenta um dia inteiro intenso com folga e 256GB dão tranquilidade por anos.",
      },
    ],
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
      "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1619953942547-233eab5a70d6?auto=format&fit=crop&w=900&q=80",
    ],
    description:
      "Carregador compacto com tecnologia GaN II de 65W e 3 portas (2x USB-C + 1x USB-A), capaz de alimentar notebooks como MacBook Air, Dell XPS e celulares com carga rápida PPS/PD 3.0.\n\nSubstitui três fontes separadas na mochila com proteção térmica inteligente em tempo real.",
    category: "Acessórios",
    store: "amazon",
    price: 169.9,
    oldPrice: 239.9,
    rating: 4.9,
    reviewCount: 970,
    reviews: [
      {
        author: "Matheus D.",
        rating: 5,
        date: "há 5 dias",
        comment:
          "Carrega meu notebook e celular ao mesmo tempo sem esquentar demais. Essencial para viagens.",
      },
    ],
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

function normalizeProduct(raw: Product): Product {
  const seedMatch = INITIAL_SEED_PRODUCTS.find((item) => item.id === raw.id);
  const rawImages =
    Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images.filter(Boolean)
      : seedMatch?.images ?? (raw.imageUrl ? [raw.imageUrl] : []);
  const images = Array.from(
    new Set(rawImages.map((u) => toHighResImageUrl(u, "full")))
  );

  const rawReviews =
    Array.isArray(raw.reviews) && raw.reviews.length > 0
      ? raw.reviews
      : seedMatch?.reviews;

  const reviews = rawReviews?.slice(0, MAX_REVIEWS).map((rev, idx) => {
    const seedRev = seedMatch?.reviews?.[idx];
    const photos =
      rev.photos && rev.photos.length > 0
        ? rev.photos.map((p) => toHighResImageUrl(p, "full"))
        : seedRev?.photos?.map((p) => toHighResImageUrl(p, "full"));
    return {
      ...rev,
      photos: photos && photos.length > 0 ? photos : undefined,
    };
  });

  return {
    ...raw,
    imageUrl: toHighResImageUrl(raw.imageUrl || images[0] || "", "full"),
    images,
    videoUrl: raw.videoUrl ?? seedMatch?.videoUrl,
    description:
      raw.description ??
      seedMatch?.description ??
      raw.curatorNote ??
      "",
    rating: raw.rating ?? seedMatch?.rating,
    reviewCount: raw.reviewCount ?? seedMatch?.reviewCount,
    reviews,
  };
}

function writeAll(products: Product[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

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

  create(input: ProductInput): Product {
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
    const updated = [newProduct, ...this.getAll()];
    writeAll(updated);
    return newProduct;
  },

  update(id: string, patch: Partial<ProductInput>): Product | null {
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
