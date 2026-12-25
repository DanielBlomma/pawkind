import { expect } from "@playwright/test";

import { expectSeen } from "./seen";
import type { State, Texts } from "./state";

type Shown = [path: string, heading: (t: Texts) => string];

const unknown: Shown[] = [
  ["/no-such-page", (t) => t.NotFound.title],
  ["/shelter/no-such-shelter", (t) => t.NotFound.title],
  ...["/donate", "/sponsor", "/update", "/donate/review?amount=20", "/donate/receipt?ref=SIM-PAGE-TEST"].map(
    (end): Shown => [`/campaigns/no-such-campaign${end}`, (t) => t.Campaign.notFoundTitle],
  ),
];

/** A wrong query of a review goes back to the form of its step (B-138 T3). */
const wrong: [path: string, form: RegExp][] = [
  ["/campaigns/milo-vaccines/donate/review?amount=abc", /\/campaigns\/milo-vaccines\/donate$/],
  ["/campaigns/milo-vaccines/donate/review?amount=20&amount=30", /\/campaigns\/milo-vaccines\/donate$/],
  ["/sponsors/review?campaigns=no-such-campaign&amount=500", /\/sponsors$/],
  ["/sponsors/review?campaigns=milo-vaccines&amount=5", /\/sponsors$/],
  ["/sponsors/review?campaigns=milo-vaccines&amount=500&amount=600", /\/sponsors$/],
];

/** The not-found page of each unknown address, and the form after a wrong query. A not-found page is a 404 document. */
export const notFoundStates: State[] = [
  ...unknown.map(([path, heading]): State => ({
    name: "the not-found page",
    path,
    act: async (page, t) => {
      await expect(page.locator("main h1")).toHaveText(heading(t));
      await expectSeen(page.locator("main h1"));
    },
  })),
  ...wrong.map(([path, form]): State => ({
    name: "the form after a wrong query",
    path,
    act: async (page) => {
      await expect(page).toHaveURL(form);
      await expectSeen(page.getByRole("main").getByRole("button").first());
    },
  })),
];
