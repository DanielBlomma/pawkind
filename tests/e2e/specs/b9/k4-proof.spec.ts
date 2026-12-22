import { expectNoAccountOrCard } from "./account";
import { amountStep, text, widths } from "./data";
import { proofAtTitle, test } from "./fixture";

for (const width of widths) {
  test(`K4 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("en"));
    await page.getByRole("radio", { name: text.en.other }).check();
    await expectNoAccountOrCard(page);
    await proofAtTitle(page, `k4-${width}`);
  });
}
