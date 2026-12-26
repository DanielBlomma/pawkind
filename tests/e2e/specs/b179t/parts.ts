import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../b122t/see";
import { approved } from "../b122t/tips";
import { fill } from "../b12-new-helpers";
import { type Loc } from "../b12t";
import { fillRest } from "../b144t/checks";
import { form, next, open } from "../b144t/form";
import { expectTips, step1 } from "../b179/step1";

/** The form of a new campaign in one locale (f), and the parts of step 1 with the tips (s). */
export async function openForm(page: Page, locale: Loc) {
  const f = form(page, locale);
  await open(f);
  return { f, s: step1(page, locale) };
}

export type Parts = Awaited<ReturnType<typeof openForm>>;

/** The width of the picture in the preview, 0 when the browser did not decode it. */
export const decoded = (image: HTMLImageElement) => (image.complete ? image.naturalWidth : 0);

/** The user sees the decoded photo and the approved tips, and the live region has the file name and the tips. */
export async function expectPhotoAndTips({ f, s }: Parts, name: string) {
  await expectTips(s, name);
  await expect(s.tips.getByRole("listitem")).toHaveText(approved[f.locale]);
  await expect.poll(() => s.preview.evaluate(decoded)).toBeGreaterThan(0);
  await expectSeen(s.main.getByText(fill(f.t.selectedFile, { name }), { exact: true }));
  await expect(s.main.getByRole("alert")).toHaveCount(0);
}

/** Continue from step 1 with the photo to step 2, then with the facts to step 3. */
export async function toStep3({ f }: Parts) {
  await next(f, 2);
  await fillRest(f, "Pip");
  await f.radio("dog").check();
  await next(f, 3);
}

/** No preview, no tips, and no announcement of tips. */
export async function expectNoTips({ s }: Parts) {
  await expect(s.preview).toHaveCount(0);
  await expect(s.tips).toHaveCount(0);
  await expect(s.live).toHaveText("");
}
