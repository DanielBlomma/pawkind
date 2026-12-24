import { expect } from "@playwright/test";

import type { State } from "./state";
import { moderator as user } from "./users";

/** The pages of a logged-in moderator that change no shared data. The decisions are in donate/b138. */
export const moderatorStates: State[] = [
  {
    name: "the review queue of the moderator",
    path: "/moderation",
    user,
    // The controls work only after the hydration (#2413).
    act: (page) => expect(page.locator("li.moderation-item button").first()).toBeEnabled(),
  },
  {
    name: "the shelter history of the moderator with no decision",
    path: "/moderation/shelters/paws-haven-kl",
    user,
    act: (page, t) => expect(page.getByText(t.Moderation.historyEmpty)).toBeVisible(),
  },
  {
    name: "the AI and approval history of the moderator with no row",
    path: "/provenance/milo-vaccines",
    user,
    act: (page, t) => expect(page.getByText(t.Provenance.empty)).toBeVisible(),
  },
];
