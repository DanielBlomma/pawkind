import type { Page } from "@playwright/test";

import type en from "../../../../apps/web/messages/en.json";

/** The texts of one locale, from the message file of the app. */
export type Texts = typeof en;

/**
 * One state that a visitor sees after an action (B-138): the page path without the locale, and the steps that open the
 * state. The steps end with a check that the state shows, so the scan never runs on the page before the action.
 * holds: the state holds a request open, so the test does not wait for the network after the steps.
 * emptyTab: the tab has no saved receipt, sponsorship or new campaign.
 * user: logs in the user of a logged-in state before the page opens (B-138 T2).
 */
export type State = {
  name: string;
  path: string;
  act: (page: Page, t: Texts) => Promise<void>;
  holds?: true;
  emptyTab?: true;
  user?: (page: Page) => Promise<void>;
};
