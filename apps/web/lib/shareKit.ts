import { routing, type Locale } from "../i18n/routing";

/** The networks of the Share kit (B-139), in the sequence of the API. */
export const shareNetworks = ["facebook", "instagram", "tiktok"] as const;
export type ShareNetwork = (typeof shareNetworks)[number];

/** One post. text is the full post with the link; link has ?src= of the network. */
export interface SharePost {
  network: ShareNetwork;
  locale: Locale;
  text: string;
  link: string;
}

/** The answer of GET .../share-kit (services/api/app/shelter_campaigns/share_kit.py). */
export type ShareKit = { state: "in_progress" | "failed" } | { state: "ready"; texts: SharePost[] };

function isPost(value: unknown): value is SharePost {
  if (typeof value !== "object" || value === null) return false;
  const { network, locale, text, link } = value as Record<string, unknown>;
  const known = shareNetworks.includes(network as ShareNetwork) && routing.locales.includes(locale as Locale);
  return known && typeof text === "string" && typeof link === "string";
}

/** True only for a complete answer: when ready, one text for each network in each language. */
export function isShareKit(value: unknown): value is ShareKit {
  if (typeof value !== "object" || value === null) return false;
  const { state, texts } = value as Record<string, unknown>;
  if (state === "in_progress" || state === "failed") return true;
  if (state !== "ready" || !Array.isArray(texts) || !texts.every(isPost)) return false;
  const pairs = new Set(texts.map((post) => `${post.network}:${post.locale}`));
  return texts.length === shareNetworks.length * routing.locales.length && pairs.size === texts.length;
}
