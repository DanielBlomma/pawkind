import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { openKit, postParts, posts } from "./kit";

// The approved facts of the seed campaign milo-vaccines (services/api/app/seed/demo_fixtures.json): en is its language.
const care = "Pays for Milo's first two vaccines and a health check.";
const standard = (link: (locale: string, network: string) => string) => [
  `Help Milo, a cat.\nThe money pays for: ${care}\nOur target is RM 500.\nDonate here: ${link("en", "facebook")}`,
  `Help Milo, a cat.\nFor: ${care}\nTarget: RM 500\nDonate: ${link("en", "instagram")}\n#PawKind`,
  `Help Milo: ${care}\nTarget: RM 500\n${link("en", "tiktok")}\n#PawKind`,
  `Bantu Milo, seekor kucing.\nWang ini membayar untuk: ${care}\nSasaran kami ialah RM 500.\nDerma di sini: ${link("ms", "facebook")}`,
  `Bantu Milo, seekor kucing.\nUntuk: ${care}\nSasaran: RM 500\nDerma: ${link("ms", "instagram")}\n#PawKind`,
  `Bantu Milo: ${care}\nSasaran: RM 500\n${link("ms", "tiktok")}\n#PawKind`,
];

// K2: the e2e worker has no model key, so each post is the standard template with the approved facts only.
test("the 6 posts are the standard template texts, and the care need keeps the language of the shelter", async ({ page, baseURL }) => {
  await openKit(page, "en");
  const link = (locale: string, network: string) => `${baseURL}/${locale}/campaigns/milo-vaccines?src=${network}`;
  expect((await postParts(posts(page))).map((part) => part.text)).toEqual(standard(link));
  const cares = posts(page).locator(".share-kit-text span");
  await expect(cares).toHaveText(Array(6).fill(care));
  expect(await cares.evaluateAll((all) => all.map((span) => span.getAttribute("lang")))).toEqual(Array(6).fill("en"));
});
