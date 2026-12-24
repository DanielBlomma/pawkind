import { devices, expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { messages } from "./messages";

// B-164: an unknown /api path with the shape of a locale page (/api/help is /[locale]/help) gives the English 404 page.
const paths = [
  "/api/help",
  "/api/settings",
  "/api/shelters",
  "/api/sponsors",
  "/api/moderation",
  "/api/my-animals",
  "/api/shelters/login",
  "/api/campaigns/no-such-campaign",
  "/api/help/",
  "/api/help/a/b",
  "/api/xx",
];
const agents = { Googlebot: "Googlebot/2.1 (+http://www.google.com/bot.html)", Chrome: devices["Desktop Chrome"].userAgent };
const t = messages.en;

test.use({ document404: true });

for (const [agent, userAgent] of Object.entries(agents)) {
  for (const javaScriptEnabled of [true, false]) {
    test.describe(`${agent}, JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
      test.use({ userAgent, javaScriptEnabled });
      for (const path of paths) {
        test(`${path} gives the English 404 page`, async ({ page, request }) => {
          const answer = await request.get(path, { headers: { "User-Agent": userAgent } });
          expect(answer.status()).toBe(404);
          expect(await answer.text()).toMatch(/^<!DOCTYPE html><html lang="en"/);

          expect((await page.goto(path))?.status()).toBe(404);
          await expect(page.locator("html")).toHaveAttribute("lang", "en");
          await expect(page).toHaveTitle(`${t.NotFound.title} – ${t.Metadata.title}`);
          await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.NotFound.title);
          await expect(page.getByRole("main")).toContainText(t.NotFound.text);
        });
      }
    });
  }
}
