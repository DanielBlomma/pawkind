import { expect, type Page } from "@playwright/test";

import type { makePhoto } from "./photos";
import type { Place } from "./places";

type Photo = Awaited<ReturnType<typeof makePhoto>>;

/** The member selects the photo. The result is the status and the body of the API answer. */
export async function upload(page: Page, { input }: Place, photo: Photo) {
  await expect(input).toBeEnabled();
  const answer = page.waitForResponse((r) => r.request().method() === "PUT" && r.url().endsWith("/photo"));
  await input.setInputFiles(photo);
  const response = await answer;
  return [response.status(), await response.json()] as const;
}

/** The member sees the text in the status line, which a screen reader says (role=status). */
export async function expectStatus({ status }: Place, text: string, error: boolean) {
  await expect(status).toHaveText(text);
  await expect(status).toHaveRole("status");
  await expect(status).toHaveAttribute("data-error", String(error));
  await status.scrollIntoViewIfNeeded();
  expect(await status.evaluate((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))).toBe(true);
  const box = await status.boundingBox();
  expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThan(0);
  await expect(status).toBeInViewport();
}

/** The two photo paths of the own page: the shelter photo and the photo of the only team person. */
export async function photosOf(page: Page, shelter: string): Promise<(string | null)[]> {
  const answer = await page.request.get(`/api/shelters/${shelter}/page`);
  expect(answer.status()).toBe(200);
  const own = await answer.json();
  return [own.photo, own.team[0].photo];
}
