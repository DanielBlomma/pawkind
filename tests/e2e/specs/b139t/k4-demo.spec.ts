import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { linkTo } from "./kit";
import { followLink, hostsOf } from "./links";
import { shot } from "./shots";

const networks = ["facebook", "instagram", "tiktok"];
const locales = ["en", "en", "en", "ms", "ms", "ms"] as const;
// The name of the seed campaign in each language (services/api/app/seed/demo_fixtures.json).
const title = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

// B-139 K4 (tester), demo shelter: a click on each of the 6 links opens the campaign page in the language of the post,
// with ?src= of its network. All requests from the first dashboard to the last campaign page go only to the app.
test("k4 demo: each post link opens the campaign page with its source tag, and only the app loads", async ({ page, baseURL }) => {
  test.setTimeout(90_000);
  const hosts = hostsOf(page);
  const link = linkTo(baseURL, "milo-vaccines");
  for (const [index, locale] of locales.entries()) {
    const href = await followLink(page, "/en/shelters/demo", "card-milo-vaccines", index, locale);
    expect(href).toBe(link(locale, networks[index % 3]));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title[locale]);
    if (index === 0) await shot(page, "k4", page.getByRole("banner"), page.getByRole("heading", { level: 1 }));
  }
  expect([...hosts]).toEqual([new URL(baseURL!).host]);
});
