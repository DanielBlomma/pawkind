import { expect } from "@playwright/test";

import { expectLoaded, fill } from "./b12-new-helpers";
import type { NewCampaign } from "./b12-new-page";

/** Back to step 1 and forward again keeps the photo and all facts, also the evidence file. */
export async function backKeepsData({ main, heading, t, step }: NewCampaign) {
  await main.getByRole("button", { name: t.back }).click();
  await expect(heading).toContainText(step(1));
  await expectLoaded(main.getByRole("img", { name: t.photoPreview }));
  await expect(main.getByText(fill(t.selectedFile, { name: "bobby.png" }))).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await expect(heading).toContainText(step(2));
  await expect(main.getByLabel(t.animalNameLabel)).toHaveValue("Bobby");
  await expect(main.getByLabel(t.species.dog)).toBeChecked();
  await expect(main.getByLabel(t.careNeedLabel)).toHaveValue("Surgery on a broken leg");
  await expect(main.getByLabel(t.targetLabel)).toHaveValue("1,500");
  await expect(main.getByText(fill(t.selectedFile, { name: "estimate.pdf" }))).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
}
