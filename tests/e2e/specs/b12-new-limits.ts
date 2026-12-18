import { expect } from "@playwright/test";

import { fill, pattern, pdf } from "./b12-new-helpers";
import type { NewCampaign } from "./b12-new-page";

/** Step 2: the target hint and the errors give the limits RM 50 and RM 50,000. Then all facts. */
export async function targetLimits({ main, t }: NewCampaign) {
  const limits = { min: "RM 50", max: "RM 50,000" };
  const target = main.getByLabel(t.targetLabel);
  await expect(target).toHaveAccessibleDescription(pattern(fill(t.targetHint, limits)));
  await target.fill("49.99");
  await main.getByRole("button", { name: t.continue }).click();
  await expect(target).toHaveAccessibleDescription(pattern(fill(t.errors.target.min, limits)));
  await target.fill("50000.01");
  await main.getByRole("button", { name: t.continue }).click();
  await expect(target).toHaveAccessibleDescription(pattern(fill(t.errors.target.max, limits)));

  await main.getByLabel(t.animalNameLabel).fill("Bobby");
  await main.getByLabel(t.species.dog).check();
  await main.getByLabel(t.careNeedLabel).fill("Surgery on a broken leg");
  await target.fill("1,500");
  await main.getByLabel(t.evidenceLabel).setInputFiles(pdf);
}
