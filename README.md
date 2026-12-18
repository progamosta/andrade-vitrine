# Andrade — Vitrine de Ofertas de Eletrônicos

MVP web de vitrine de afiliados com foco em eletrônicos (Amazon e Mercado Livre), construído com Next.js (App Router), TypeScript e Tailwind CSS.

## Rotas principais

- **Vitrine Pública:** `/`
- **Painel Admin:** `/admin`
- **API de Captura (OpenGraph):** `POST /api/scrape`

> **Nota:** `ADMIN_AUTH_ENABLED = false` em `src/lib/config.ts` para testes diretos no `/admin`. Para proteger em produção, altere para `true` e configure `NEXT_PUBLIC_ADMIN_PASSCODE`.

## Rodar localmente

```bash
npm install
npm run dev
```

## Configuração rápida

1. **Telegram:** atualize `telegramUrl` em `src/lib/config.ts`.
2. **Autenticação Admin:** mude `ADMIN_AUTH_ENABLED` para `true` em `src/lib/config.ts` e defina `NEXT_PUBLIC_ADMIN_PASSCODE`.
3. **Banco de dados futuro:** substitua a implementação de `productStorage` em `src/lib/storage.ts`.
