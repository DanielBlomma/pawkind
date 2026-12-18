import { expect } from "@playwright/test";

import { expectLoaded } from "./b12-new-helpers";
import type { NewCampaign } from "./b12-new-page";

/** Step 1: no photo gives an error in the summary (role alert, with the focus) and at the field. */
export async function photoErrors({ main, heading, t, step }: NewCampaign, photo: { name: string; mimeType: string; buffer: Buffer }) {
  await expect(heading).toContainText(step(1));
  await main.getByRole("button", { name: t.continue }).click();
  await expect(main.getByRole("alert")).toContainText(t.errors.photoRequired);
  await expect(main.locator(".new-campaign-summary")).toBeFocused();
  const photoInput = main.getByLabel(t.photoLabel);
  await expect(photoInput).toHaveAccessibleDescription(new RegExp(t.errors.photoRequired));
  await expect(photoInput).toHaveAttribute("aria-invalid", "true");

  await photoInput.setInputFiles(photo);
  await expectLoaded(main.getByRole("img", { name: t.photoPreview }));
  await expect(main.getByRole("alert")).toHaveCount(0);
  await main.getByRole("button", { name: t.continue }).click();
}
