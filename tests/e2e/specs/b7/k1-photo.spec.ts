import { expect, test } from "@playwright/test";

import { consoleErrors } from "../consoleErrors";
import { allIds, cards, expectList } from "./steps";

test("K1 the photo does not change the sequence of the campaigns", async ({ page }) => {
  const errors = consoleErrors(page);
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  // Other drawings for each species: the sequence stays the fixture sequence.
  const swap: Record<string, string> = { cat: "dog", dog: "rabbit", rabbit: "cat" };
  await page.route("**/demo/*.svg", async (route) => {
    const species = route.request().url().match(/demo\/(\w+)\.svg/)![1];
    const response = await route.fetch({ url: route.request().url().replace(`${species}.svg`, `${swap[species]}.svg`) });
    await route.fulfill({ response });
  });
  await page.goto("/en");
  await expectList(page, "en", allIds);
  await expect(cards(page).first().locator("img")).toHaveJSProperty("complete", true);

  // No image at all: the same cards in the same sequence.
  await page.unroute("**/demo/*.svg");
  await page.route("**/demo/*.svg", (route) => route.abort());
  await page.reload();
  await expectList(page, "en", allIds);
  // Each aborted image gives a known console error. Each other console error and each page error fails.
  const aborted = (text: string) => text.includes("net::ERR_FAILED") && /\/demo\/\w+\.svg/.test(text);
  expect(pageErrors).toEqual([]);
  expect(errors().filter((text) => !aborted(text))).toEqual([]);
});
