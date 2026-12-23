import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { openEdit } from "./edit";

test("the demo removes a team card in the tab", async ({ page }) => {
  const edit = await openEdit(page, "/en/shelter/paws-haven-kl?edit=demo");
  const count = await edit.names.count();
  expect(count).toBeGreaterThan(0);
  const name = await edit.names.first().inputValue();
  await page.getByRole("button", { name: `Remove ${name}` }).click();
  await expect(edit.names).toHaveCount(count - 1);
  await expect(edit.add).toBeFocused();
});
