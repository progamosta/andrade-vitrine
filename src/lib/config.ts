export const SITE_CONFIG = {
  brandName: "Andrade",
  tagline: "Ofertas curadas de eletrônicos na Amazon e Mercado Livre.",
  // Substitua pelo link real do seu grupo/canal no Telegram
  telegramUrl: "https://t.me/andradeofertas",
} as const;

/**
 * Flag de autenticação do painel /admin.
 * - false: acesso livre no MVP local
 * - true: exige senha definida em ADMIN_PASSCODE (ou NEXT_PUBLIC_ADMIN_PASSCODE)
 */
export const ADMIN_AUTH_ENABLED = false;

export const ADMIN_PASSCODE =
  process.env.NEXT_PUBLIC_ADMIN_PASSCODE || "andrade2026";
