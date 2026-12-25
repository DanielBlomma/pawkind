import { expect, type Browser } from "@playwright/test";

import { seedPhoto } from "../../b174/db/photos";
import { consoleErrors } from "../../consoleErrors";
import { shelter } from "./apiPhotos";
import { expectHeroPhoto, openAt, picture, sizes } from "./shelterPage";

/**
 * A visitor with no login opens the public shelter page in English and in Malay at 1280 and 390. No answer has a
 * status of 400 or more, the hero shows the seed photo, and the page logs no error. Pictures name-1280 and name-390.
 */
export async function visitorSeesSeedPhoto(browser: Browser, name: string) {
  const visitor = await browser.newPage();
  const errors = consoleErrors(visitor);
  for (const locale of ["en", "ms"]) {
    for (const [width, height] of sizes) {
      expect(await openAt(visitor, `/${locale}/shelter/${shelter}`, width, height)).toEqual([]);
      await expectHeroPhoto(visitor, seedPhoto!);
      await picture(visitor, locale === "en" ? `${name}-${width}` : `${name}-ms-${width}`);
    }
  }
  expect(errors()).toEqual([]);
  await visitor.close();
}
