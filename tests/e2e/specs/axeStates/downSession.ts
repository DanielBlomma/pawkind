import type { Page } from "@playwright/test";

import { text, type DownPage } from "./downPages";
import type { Texts } from "./state";
import { moderator } from "./users";

const main = (page: Page) => page.getByRole("main");
export const logOut = (page: Page, t: Texts) => main(page).getByRole("button", { name: t.Shelter.logOut });
const back = (page: Page, name: string) => main(page).getByRole("link", { name });

/** The moderator pages when the session check answers and each data request fails (authOnlyApi.ts, B-138 T3). */
const pages: DownPage[] = [
  { path: "/moderation", seen: (p, t) => [text(p, t.Moderation.loadError), logOut(p, t)] },
  ...["shelters/paws-haven-kl", "campaigns/milo-vaccines"].map(
    (id): DownPage => ({
      path: `/moderation/${id}`,
      seen: (p, t) => [text(p, t.Moderation.historyError), logOut(p, t), back(p, t.Moderation.backToQueue)],
    }),
  ),
  { path: "/provenance/milo-vaccines", seen: (p, t) => [text(p, t.Provenance.loadError), back(p, t.Provenance.backToQueue)] },
];
export const moderatorPages = pages.map((one): DownPage => ({ ...one, user: moderator, authOnly: true }));
