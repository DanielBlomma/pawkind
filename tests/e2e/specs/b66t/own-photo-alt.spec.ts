import { expect } from "@playwright/test";

import { locales } from "../b19/login";
import { approveAsFood } from "../b66/moderator";
import { test } from "../consoleErrors";
import { sendWithoutStep } from "./send";
import { stubDraft, titleOf } from "./stub";
import { hiddenAfterEach } from "./hide";

const hide = hiddenAfterEach();

// The words of the alt text of the seed images: a demo drawing, not a photo.
const drawing = { en: "demo drawing", ms: "Lukisan demo" };

/** B-66: the campaign page shows the photo of the shelter, so its alt text does not call it a demo drawing. */
test("the photo of the shelter on the campaign page has a true alt text in en and ms", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const title = titleOf("Stubfail", "en");
  const id = hide(await stubDraft(page, "en", title));
  await sendWithoutStep(page, "en", id, "failed");
  const mod = await approveAsFood(browser, "en", title, async () => {});
  expect(mod.errors()).toEqual([]);
  for (const locale of locales) {
    await page.goto(`/${locale}/campaigns/${id}`);
    const image = page.locator("img.campaign-image");
    await expect(image).toHaveAttribute("src", new RegExp(`/campaigns/${id}/photos/`));
    await expect(image).toHaveAttribute("alt", /Luna/);
    await expect(image).not.toHaveAttribute("alt", new RegExp(drawing[locale]));
  }
});
