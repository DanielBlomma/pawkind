import type { Page } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { messages } from "../../campaignText";
import { test } from "../api";
import { expectNoCampaigns } from "../campaigns";
import { expectNoShelters } from "../shelters";
import { views } from "../visit";
import { visitSilentApi } from "../visits";

// B-228 criterion 2: the API accepts the connection and never answers. The errors come after the limit of a read, not
// later, also for a visitor with a session.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const session of [false, true]) {
  const visitor = session ? "session" : "visitor";
  test(`Discover for a ${visitor}: the errors come after one limit`, async ({ browser, startApi }) => {
    test.setTimeout(60_000);
    const api = await startApi(() => "silent");
    const visits = views.map(({ locale, viewport }) => ({
      path: `/${locale}`,
      viewport,
      name: `silent-${visitor}-${locale}`,
      reads: [`/campaigns?locale=${locale}`, "/shelter-pages", ...(session ? ["/auth/me"] : [])],
      error: messages(locale).Browse.loadError,
      check: async (page: Page) => {
        await expectNoShelters(page, locale);
        await expectNoCampaigns(page, locale);
      },
    }));
    await visitSilentApi(browser, api, visits, session);
  });
}
