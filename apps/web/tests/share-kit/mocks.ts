import { vi } from "vitest";

import type { ShareKit, SharePost } from "../../lib/shareKit";
import type { PostPart } from "../../lib/sharePostParts";

/** The mock of the server action of the Share kit (B-139). Each test file calls vi.mock with it. */
export const fetchKit = vi.fn<(shelterId: string, id: string, retry: boolean) => Promise<ShareKit | null>>();

export const link = (locale: string, network: string) => `http://web.test/${locale}/campaigns/milo-vaccines?src=${network}`;
export const care = { en: "Two vaccines for Milo.", ms: "Dua vaksin untuk Milo." };

/** The parts of a post: the care need is in the language of the shelter (first). */
function postParts(network: string, locale: string, first: "en" | "ms"): PostPart[] {
  const head = { kind: "text", text: `Help Milo (${network}, ${locale}).\nFor: ` } as const;
  const tail = { kind: "text", text: "\nTarget: RM 300\n" } as const;
  return [head, { kind: "care_need", text: care[first] }, tail, { kind: "link", text: link(locale, network) }];
}

export const postText = (network: string, locale: string, first: "en" | "ms" = "en") =>
  postParts(network, locale, first)
    .map((part) => part.text)
    .join("");

function post(locale: "en" | "ms", network: SharePost["network"], first: "en" | "ms"): SharePost {
  const parts = postParts(network, locale, first);
  return { network, locale, link: link(locale, network), text: postText(network, locale, first), parts };
}

const networks = ["facebook", "instagram", "tiktok"] as const;
const other = { en: "ms", ms: "en" } as const;

/** A ready kit with the language of the shelter first, as the API gives it. */
export function readyKit(first: "en" | "ms" = "en"): ShareKit {
  const texts = [first, other[first]].flatMap((locale) => networks.map((network) => post(locale, network, first)));
  return { state: "ready", texts, facts_locale: first };
}
