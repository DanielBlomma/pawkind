import { expect } from "@playwright/test";

import type { NewCampaign } from "./b12-new-page";

/** Step 2: each required field gives its own error. The age is optional. A summary link moves the focus. */
export async function factErrors({ main, heading, t, step }: NewCampaign) {
  await expect(heading).toContainText(step(2));
  await expect(heading).toBeFocused();
  await main.getByRole("button", { name: t.continue }).click();
  const required = [t.errors.animalNameRequired, t.errors.speciesRequired, t.errors.careNeedRequired, t.errors.target.required, t.errors.evidence.required];
  await expect(main.getByRole("alert").getByRole("link")).toHaveText(required);
  await expect(main.getByLabel(t.animalNameLabel)).toHaveAccessibleDescription(t.errors.animalNameRequired);
  await expect(main.getByRole("group", { name: t.speciesLegend })).toHaveAccessibleDescription(t.errors.speciesRequired);
  await expect(main.getByLabel(t.careNeedLabel)).toHaveAccessibleDescription(new RegExp(t.errors.careNeedRequired));
  await expect(main.getByLabel(t.targetLabel)).toHaveAccessibleDescription(new RegExp(t.errors.target.required));
  await expect(main.getByLabel(t.evidenceLabel)).toHaveAccessibleDescription(new RegExp(t.errors.evidence.required));
  await expect(main.getByLabel(t.ageLabel)).not.toHaveAttribute("aria-invalid", "true");

  await main.getByRole("alert").getByRole("link", { name: t.errors.careNeedRequired }).click();
  await expect(main.getByLabel(t.careNeedLabel)).toBeFocused();
}
