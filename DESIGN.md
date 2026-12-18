# DESIGN.md — Andrade Marketplace de Eletrônicos

## 1. Direção Visual e Modo de Superfície
- **Modo:** `Operate` (e-commerce / vitrine de alta escaneabilidade e decisão rápida).
- **Referência de mercado:** Arquitetura funcional de marketplaces reais (**Mercado Livre** e **Magazine Luiza**) — busca dominante no topo, barra de navegação por categorias limpa, cards brancos sobre fundo neutro `#F5F5F5`, preço como elemento visual mais forte, estrelas de avaliação reais e página dedicada de produto (`/produto/[id]`) com galeria + bloco de compra à direita.
- **Anti-referências:** Zero cara de template genérico de IA (sem gradientes decorativos, sem badges "ALL CAPS" desnecessários, sem banners gigantes que empurram produtos para fora da dobra, sem animações lentas em cada seção).

## 2. Paleta de Cores (Tokens)
| Papel | Token / Hex | Uso |
| --- | --- | --- |
| Fundo da página | `#F5F5F5` | Canvas principal estilo marketplace (contrasta nitidamente com os cards brancos) |
| Superfície primária | `#FFFFFF` | Cards, header, barra de categorias, bloco de compra e galeria |
| Fundo de mídia | `#F8F8F9` / `#FFFFFF` | Container de fotos de produto (`object-contain`) sem distorção |
| Borda ultra-sutil | `#E4E4E7` | Divisores de seção, contornos de cards e inputs |
| Texto primário | `#09090B` | Títulos, preços atuais, navegação ativa |
| Texto secundário | `#71717A` | Preço anterior tachado, contagem de avaliações, tempo de atualização |
| Destaque de conversão (CTA) | `#059669` | Botão principal **"Comprar na [Loja]"** / **"Ver oferta"** (hover `#047857`, texto `#FFFFFF`) |
| Destaque suave / Economia | `#ECFDF5` / `#065F46` | Selo de desconto percentual (`-31%`) e filtro **"Para você"** |
| Estrelas de avaliação | `#F59E0B` | Ícones de nota (0 a 5) com contraste imediato |

## 3. Tipografia
- **Display & Preços:** `Plus Jakarta Sans` (`600`, `700`) com `font-variant-numeric: tabular-nums` obrigatório em todos os valores monetários e descontos.
- **UI & Corpo:** `Inter` (`400`, `500`, `600`).
- **Hierarquia do card:**
  1. Foto limpa (`aspect-square`, `object-contain`)
  2. Avaliação compacta (`★ 4.8 (312)`) + selo da loja (`Amazon` / `Mercado Livre`)
  3. Título (`14px`, `line-clamp-2`, altura fixa)
  4. Preço antigo tachado (`12px`, `#71717A`) + Preço atual (`22px`, peso `700`) + selo `% OFF`
  5. Ação rápida direta ou clique no card → `/produto/[id]` na mesma guia.

## 4. Arquitetura das Telas

### Vitrine (`/`)
- **Header marketplace em 2 faixas enxutas:**
  - Faixa superior (`64px`): Logo **Andrade** à esquerda, barra de busca larga e destacada no centro (atalho `/`, botão limpar e lupa), ações à direita (**Telegram** e **Entrar com Google** / avatar).
  - Faixa inferior (`44px`, sticky): Navegação horizontal de categorias (`Para você`, `Todos`, `Periféricos`, `Áudio`, `Hardware`, `Smartphones`, `Acessórios`), contagem de resultados e seletor de ordenação (`Mais recentes`, `Menor preço`, `Melhor avaliados`).
- **Faixa de curadoria compacta (sem hero gigante):** 1 linha de valor + selos de confiança ("Curadoria diária", "Amazon & Mercado Livre", "Links verificados").
- **Grid responsivo:** `1 col` (mobile) → `2 cols` (sm) → `3 cols` (md) → `4 cols` (xl), `max-w-7xl`, gap `16px`.
- **Navegação:** Clique no card abre `/produto/[id]` na **mesma guia** via `<Link>`.

### Página do Produto (`/produto/[id]`)
- **Breadcrumb:** `Início / [Categoria] / [Título truncado]`
- **Bloco principal (2 colunas no desktop — 7/12 esquerda, 5/12 direita):**
  - **Esquerda (Galeria):** Miniaturas verticais à esquerda no desktop (horizontais abaixo no mobile) + imagem principal ampliada em fundo branco/limpo; suporte a item de **vídeo** (YouTube/Vimeo embed ou `<video>` direto) quando `videoUrl` existir.
  - **Direita (Buy Box sticky):** Selo da loja (`Amazon` / `Mercado Livre`) + tempo relativo, título completo (`22px–24px`), estrelas (`0–5`) + total de avaliações, preço antigo tachado + preço atual em destaque (`32px` `tabular-nums`) + selo `% OFF`, nota da curadoria, aviso *"Preço e estoque sujeitos a alteração na loja"*, CTA principal **"Comprar na [Loja] ↗"** (`#059669`, altura `48px`, `target="_blank" rel="noopener noreferrer sponsored"`) e botão secundário **"Copiar link"**.
- **Abaixo do bloco principal:**
  - **Descrição completa do produto** (leitura confortável `max-w-3xl`, quebras de parágrafo preservadas).
  - **Avaliações de compradores** (resumo da média em estrelas + lista de comentários com autor, nota, data e texto, ou estado limpo quando não houver avaliações cadastradas).

## 5. Princípios de Qualidade (Craft Floor)
- Contraste mínimo WCAG AA em todos os botões, preços e metadados.
- Área de toque mínima de `44px` em botões primários e miniaturas mobile.
- Fallback elegante para imagens quebradas (`ImageOff`) e estados vazios acionáveis.
- Foco visível por teclado (`focus-visible:ring-2`) em links, botões, filtros e galeria.
