import { readFile } from "node:fs/promises";

import { expect, type Page } from "@playwright/test";

import { pdf } from "./api";

const place = (page: Page) => page.evaluate(() => [location.href, Math.round(scrollY)]);

/** The action gives the evidence file with its fixed name and its bytes. The page and its scroll place do not change. */
export async function opens(page: Page, action: () => Promise<void>) {
  const before = await place(page);
  const [download] = await Promise.all([page.waitForEvent("download"), action()]);
  expect(await download.failure()).toBeNull();
  expect(download.suggestedFilename()).toBe("evidence.pdf");
  expect((await readFile(await download.path())).equals(pdf.buffer)).toBe(true);
  expect(await place(page)).toEqual(before);
  expect(page.context().pages()).toHaveLength(1);
}
