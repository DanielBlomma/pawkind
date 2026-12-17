import { expect, test } from "./b15t";

// K1: each type of help shows exactly its open campaigns. coco-food reached its target, so it never shows.
const open: Record<string, string[]> = {
  "": ["milo-vaccines", "bella-leg-surgery", "lucky-rescue", "oyen-sterilisation", "putih-food", "rimau-eye-treatment", "max-sterilisation"],
  medical: ["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"],
  food: ["putih-food"],
  sterilisation: ["oyen-sterilisation", "max-sterilisation"],
  rescue: ["lucky-rescue"],
};
const found = { en: (n: number) => `${n} campaign${n === 1 ? "" : "s"} found`, ms: (n: number) => `${n} kempen dijumpai` };

for (const locale of ["en", "ms"] as const) {
  test(`/${locale}/sponsors: each type of help shows exactly its open campaigns`, async ({ page }) => {
    await page.goto(`/${locale}/sponsors`);
    await expect(page.getByRole("main").getByRole("button").last()).toBeEnabled(); // Enabled after hydration.
    const filter = page.getByRole("main").getByRole("combobox");
    for (const cause of ["medical", "food", "sterilisation", "rescue", ""]) {
      await filter.selectOption(cause);
      const ids = open[cause];
      await expect(page.getByRole("status").filter({ hasText: found[locale](ids.length) })).toBeVisible();
      await expect(page.getByRole("checkbox")).toHaveCount(ids.length);
      const values = await page.getByRole("checkbox").evaluateAll((boxes) => boxes.map((b) => (b as HTMLInputElement).value));
      expect(values, `cause "${cause}"`).toEqual(ids);
      for (const box of await page.getByRole("checkbox").all()) await expect(box).toBeVisible();
    }
  });
}
