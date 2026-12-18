import { expect, test } from "@playwright/test";

import { expectSettingsKept } from "./kept";
import { allOnLook, labels, look, standardLook } from "./look";

test("each setting changes the page at once and stays after a reload and a language change", async ({ page }) => {
  await page.goto("/en/settings");
  expect(await look(page)).toEqual(standardLook);

  const changes = [
    ["High contrast", { background: "rgb(255, 255, 255)" }],
    ["Larger text", { fontSize: "20px" }],
    ["Simplified view", { menu: "column" }],
    ["Reduced motion", { motion: "reduce" }],
  ] as const;
  let expected: Record<string, unknown> = { ...standardLook };
  for (const [label, change] of changes) {
    const checkbox = page.getByRole("checkbox", { name: label });
    await expect(checkbox).not.toBeChecked();
    await checkbox.check();
    expected = { ...expected, ...change };
    expect(await look(page), label).toEqual(expected);
  }
  expect(expected).toEqual(allOnLook);

  await page.reload();
  expect(await look(page)).toEqual(allOnLook);
  for (const label of labels) await expect(page.getByRole("checkbox", { name: label })).toBeChecked();
  await expect(page.getByRole("banner").getByRole("combobox", { name: "Theme" })).toHaveValue("high-contrast");

  await expectSettingsKept(page);

  for (const label of ["Kontras tinggi", "Teks lebih besar", "Paparan ringkas", "Kurangkan gerakan"]) {
    await page.getByRole("checkbox", { name: label }).uncheck();
  }
  expect(await look(page)).toEqual(standardLook);
  await page.reload();
  expect(await look(page)).toEqual(standardLook);
});
