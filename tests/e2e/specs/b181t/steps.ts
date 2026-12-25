import type { Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** The card of the demo campaign Luna on the demo shelter dashboard: its heading has the animal name. */
export const lunaCard = (page: Page) =>
  page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3, name: /Luna/ }) });

export const resetButton = (page: Page, locale: Loc) =>
  page.getByRole("main").getByRole("button", { name: texts[locale].Shelter.reset });

/** The demo update of Milo on the dashboard. */
export const updateOnDashboard = (page: Page, text: string) => page.getByRole("main").getByText(text, { exact: true });
