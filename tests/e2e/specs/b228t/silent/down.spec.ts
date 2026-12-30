import { downPort } from "../../b20t/down";
import { test } from "../api";
import { expectNoCampaigns, expectNoShelters } from "../missing";
import { expectOneLimit } from "../tabs";
import { picture, views } from "../visit";

// B-228 criterion 2: the API accepts the connection and never answers. The load error comes after the limit of a read,
// not later, also for a visitor with a session.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const session of [false, true]) {
  test(`Discover ${session ? "with" : "without"} a session shows the errors after one limit`, async ({ browser, startApi }) => {
    test.setTimeout(60_000);
    await startApi(() => "silent");
    const visits = views.map(({ locale, viewport }) => ({
      path: `/${locale}`,
      viewport,
      check: async (page: Parameters<typeof picture>[0]) => {
        await expectNoShelters(page, locale);
        await expectNoCampaigns(page, locale);
        await picture(page, `silent-${locale}`);
      },
    }));
    await expectOneLimit(browser, visits, session);
  });
}
