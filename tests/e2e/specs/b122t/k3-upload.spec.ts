import type { Page } from "@playwright/test";

import type { Loc } from "../b12t";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { acceptPhoto, select, toEditor } from "./flow";
import { drawn, publishDraft } from "./publish";
import { expectSeen, tablePhoto, tipsRegion, type Upload } from "./see";

type Case = { photo: string; locale: Loc; width: number; file: (page: Page) => Promise<Upload>; shot?: string };
const blur = async () => tablePhoto("p4-blur.jpg");
const cases: Case[] = [
  { photo: "the blurred table photo p4", locale: "en", width: 1280, file: blur, shot: "k3" },
  { photo: "the blurred table photo p4", locale: "ms", width: 390, file: blur, shot: "k3-ms" },
  { photo: "a very small 2x2 photo", locale: "en", width: 390, file: (page) => drawn(page, 2, 2, ["#c08040"]) },
  { photo: "a photo with no animal", locale: "en", width: 1280, file: (page) => drawn(page, 400, 300, ["#87ceeb", "#3a7d2c"]) },
  { photo: "an all-black photo", locale: "ms", width: 1280, file: (page) => drawn(page, 400, 300, ["#000000"]) },
];

// K3: a tip never blocks the upload: a bad photo goes through step 1, gets the tips, and Publish works.
for (const { photo, locale, width, file, shot } of cases) {
  test(`${locale} at ${width}: K3 ${photo} uploads and publishes with the tips`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}/shelters/new`);
    await select(page, locale, await file(page));
    await expectSeen(tipsRegion(page, locale).getByRole("listitem").first());
    if (shot) await proof(page, `${shot}-tips`);
    await acceptPhoto(page, locale);
    await toEditor(page, locale, "Kabur", "dog");
    await publishDraft(page, locale, "Kabur");
    if (shot) await proof(page, shot);
  });
}
