import { vi } from "vitest";

import type { ShareKit, SharePost } from "../../lib/shareKit";

/** The mock of the server action of the Share kit (B-139). Each test file calls vi.mock with it. */
export const fetchKit = vi.fn<(shelterId: string, id: string, retry: boolean) => Promise<ShareKit | null>>();

export const link = (locale: string, network: string) => `http://web.test/${locale}/campaigns/milo-vaccines?src=${network}`;
export const care = { en: "Two vaccines for Milo.", ms: "Dua vaksin untuk Milo." };

/** The text of a post: the care need is in the language of the shelter (first). */
export const postText = (network: string, locale: string, first: "en" | "ms" = "en") =>
  `Help Milo (${network}, ${locale}).\nFor: ${care[first]}\nTarget: RM 300\n${link(locale, network)}`;

function post(locale: "en" | "ms", network: SharePost["network"], first: "en" | "ms"): SharePost {
  return { network, locale, link: link(locale, network), text: postText(network, locale, first) };
}

const networks = ["facebook", "instagram", "tiktok"] as const;
const other = { en: "ms", ms: "en" } as const;

/** A ready kit with the language of the shelter first, as the API gives it. */
export function readyKit(first: "en" | "ms" = "en"): ShareKit {
  const texts = [first, other[first]].flatMap((locale) => networks.map((network) => post(locale, network, first)));
  return { state: "ready", texts, care_need: { text: care[first], locale: first } };
}
