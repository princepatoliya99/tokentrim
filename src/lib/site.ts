/** Canonical public origin for absolute OG/Twitter URLs. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://tokentrim-ebon.vercel.app"
).replace(/\/$/, "");
