import { expect } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { messages } from "../../campaignText";
import { withDonor, withMember } from "../account";
import { test } from "../api";
import { seeError } from "../pages/visits";
import { seeAll } from "../seen";
import { picture, timedVisit, views } from "../visit";

// B-228: the campaign read fails. A logged-in visitor of a campaign page gets the load error at once, with the header of
// the account. When the account check never answers, the page does not wait for it.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
const campaign = "/campaigns/milo-vaccines";
const cases = [
  { name: "a donor keeps My animals", login: withDonor, account: "ok", links: 1 },
  { name: "a shelter member gets no link of a donor", login: withMember, account: "ok", links: 0 },
  { name: "a donor with no answer of the account check", login: withDonor, account: "silent", links: 0 },
] as const;

for (const { locale, viewport } of [views[0], views[3]]) {
  for (const { name, login, account, links } of cases) {
    test(`/${locale} at ${viewport.width}: ${name}`, async ({ page, startApi }) => {
      await page.setViewportSize(viewport);
      await login(page, async () => {
        const api = await startApi((path) => (path === "/auth/me" ? account : "fail"));
        const waited = await timedVisit(page, `/${locale}${campaign}`, () => seeError(page, "campaign", locale));
        expect(waited).toBeLessThan(3000);
        await seeAll(page.getByRole("banner").getByRole("link", { name: messages(locale).Nav.myAnimals }), links);
        expect(api.log).toEqual(expect.arrayContaining([`GET ${campaign} 503`, `GET /auth/me ${account === "ok" ? 200 : account}`]));
        await picture(page, `session-${name.replaceAll(" ", "-")}`);
      });
    });
  }
}
