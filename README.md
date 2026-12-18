# Andrade — Vitrine de Ofertas de Eletrônicos

MVP web de vitrine de afiliados com foco em eletrônicos (Amazon e Mercado Livre), login com Google (Auth.js v5) e preferências personalizadas por usuário.

## Rotas principais

- **Vitrine Pública:** `/`
- **Painel Admin (protegido por `ADMIN_EMAIL` via Google):** `/admin`
- **Auth.js (Google OAuth):** `/api/auth/[...nextauth]`
- **API de Captura (OpenGraph):** `POST /api/scrape`

## Configuração local

1. Copie `.env.example` para `.env.local` e preencha `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` e `ADMIN_EMAIL`.
2. Instale e rode:

```bash
npm install
npm run dev
```
