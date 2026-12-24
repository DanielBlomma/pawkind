import { expect, type Page } from "@playwright/test";

import { type Loc, texts } from "../b19/login";
import { pictures } from "../b22t/picture";
import { expectSeen } from "../b158t/seen";
import { fill } from "./public";

/**
 * After a failed translation (#3242): the page in the other language shows the original title with its lang and the
 * note; the page in the original language has no note. With picture (en by default), the page gives the pictures k3.
 */
export async function expectOriginal(page: Page, original: Loc, id: string, title: string, picture = original === "en") {
  const other = original === "en" ? "ms" : "en";
  const heading = page.getByRole("heading", { level: 1 });
  await page.goto(`/${other}/campaigns/${id}`);
  await expect(heading).toHaveText(title);
  await expect(heading).toHaveAttribute("lang", original);
  const note = fill(texts[other].Campaign.originalOnly, { language: texts[other].Languages[original] });
  await expect(page.locator(".campaign-translation")).toHaveText(note);
  await expectSeen(page.locator(".campaign-translation"));
  if (picture) await pictures(page, "k3");
  await page.goto(`/${original}/campaigns/${id}`);
  await expect(heading).toHaveText(title);
  await expect(page.locator(".campaign-translation")).toHaveCount(0);
}
