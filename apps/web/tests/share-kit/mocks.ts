import { vi } from "vitest";

import type { ShareKit, SharePost } from "../../lib/shareKit";

/** The mock of the server action of the Share kit (B-139). Each test file calls vi.mock with it. */
export const fetchKit = vi.fn<(shelterId: string, id: string, retry: boolean) => Promise<ShareKit | null>>();

const link = (locale: string, network: string) => `http://web.test/${locale}/campaigns/milo-vaccines?src=${network}`;

function post(locale: "en" | "ms", network: SharePost["network"]): SharePost {
  const url = link(locale, network);
  return { network, locale, link: url, text: `Help Milo (${network}, ${locale}).\nTarget: RM 300\n${url}` };
}

const networks = ["facebook", "instagram", "tiktok"] as const;
const other = { en: "ms", ms: "en" } as const;

/** A ready kit with the language of the shelter first, as the API gives it. */
export function readyKit(first: "en" | "ms" = "en"): ShareKit {
  return { state: "ready", texts: [first, other[first]].flatMap((locale) => networks.map((network) => post(locale, network))) };
}
