import { expect, type Page } from "@playwright/test";

import type { State, Texts } from "../../axeStates/state";
import { moderator } from "../../axeStates/users";
import type { Made } from "./campaigns";
import { openPath } from "./shelters";

type Shown = (page: Page, t: Texts) => ReturnType<Page["locator"]>;
const historyRow: Shown = (page) => page.locator("ol.moderation-history > li").first();
const decisionRow: Shown = (page, t) => page.getByText(t.Provenance.what.moderator_decision);

/** The histories of the moderator after the decisions of the setup, each with a row. */
export function historyStates(made: () => Made): State[] {
  const pages: [string, () => string, Shown][] = [
    ["the shelter history with a decision", () => `/moderation/shelters/${made().id}`, historyRow],
    ["the campaign history with a decision", () => `/moderation/campaigns/${made().rejected.id}`, historyRow],
    ["the AI and approval history of the moderator with a decision", () => `/provenance/${made().rejected.id}`, decisionRow],
  ];
  return pages.map(([name, path, shown]) => ({
    name,
    path: "/moderation",
    user: moderator,
    act: async (page, t) => {
      await openPath(page, path());
      await expect(shown(page, t)).toBeVisible();
    },
  }));
}
