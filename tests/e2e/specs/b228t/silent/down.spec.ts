import { downPort } from "../../b20t/down";
import { messages } from "../../campaignText";
import { test } from "../api";
import { expectNoCampaigns } from "../campaigns";
import { addSession, expectOneLimit } from "../limit";
import { tryAgain } from "../seen";
import { expectNoShelters } from "../shelters";
import { picture, views } from "../visit";

// B-228 criterion 2: the API accepts the connection and never answers. The errors come after the limit of a read, not
// later, also for a visitor with a session.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
test.setTimeout(60_000);

for (const { locale, viewport } of views) {
  for (const session of [false, true]) {
    const visitor = session ? "session" : "visitor";
    test(`/${locale} at ${viewport.width} for a ${visitor}: the errors come after one limit`, async ({ page, startApi }) => {
      const t = messages(locale);
      await page.setViewportSize(viewport);
      if (session) await addSession(page);
      const api = await startApi(() => "silent");
      const shown = [
        page.locator("#map").getByText(t.DiscoverMap.error),
        tryAgain(page, locale, "#map"),
        page.locator("#story").getByText(t.Browse.loadError),
        page.locator("#campaigns").getByText(t.Browse.loadError),
        tryAgain(page, locale, "#campaigns"),
      ];
      const reads = [`/campaigns?locale=${locale}`, "/shelter-pages", ...(session ? ["/auth/me"] : [])];
      await expectOneLimit(page, `/${locale}`, shown, api, reads);
      await expectNoShelters(page, locale);
      await expectNoCampaigns(page, locale);
      await picture(page, `silent-${visitor}-${locale}`);
    });
  }
}
