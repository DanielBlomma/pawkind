import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

/**
 * B-31: the sponsor page shows up to 3 recommendations above the full list, each with the rules that selected it.
 * The data comes from the API with the demo seed. A recommendation selects the same campaign as its checkbox.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test("the recommendations show their rules above the full list, and Select selects the checkbox", async ({ page }) => {
  await page.goto("/en/sponsors");
  const type = page.getByRole("combobox", { name: "Type of help" });
  await expect(type).toBeEnabled();
  await type.selectOption("medical");
  await page.getByRole("textbox", { name: "Amount in RM" }).fill("400");

  const section = page.getByRole("region", { name: "Recommended for you" });
  await expect(section.getByRole("heading", { level: 3 })).toHaveText([
    "Vaccines for Milo",
    "Eye treatment for Rimau",
    "Leg surgery for Bella",
  ]);
  await expect(section.getByRole("listitem").first().getByRole("listitem")).toHaveText([
    "Same type of help as your choice: Medical care",
    "The need is verified",
    /^The remaining need of RM\s380 is within your amount$/,
  ]);
  const boxes = page.getByRole("checkbox");
  await expect(boxes).toHaveCount(3);

  const select = section.getByRole("button", { name: "Select Eye treatment for Rimau" });
  const size = await select.boundingBox();
  expect(Math.min(size?.width ?? 0, size?.height ?? 0)).toBeGreaterThanOrEqual(44);
  await select.tap();
  await expect(page.getByRole("checkbox", { name: "Eye treatment for Rimau" })).toBeChecked();
  await expect(section.getByRole("button", { name: "Selected Eye treatment for Rimau" })).toHaveAttribute("aria-pressed", "true");

  await type.selectOption("");
  await expect(boxes).toHaveCount(7);
});
