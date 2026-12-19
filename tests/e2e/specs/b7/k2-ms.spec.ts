import { test } from "../consoleErrors";
import { allIds, chip, expectList } from "./steps";

test("K2 /ms a chip filters the list and the count is in Malay", async ({ page }) => {
  await page.goto("/ms");
  await expectList(page, "ms", allIds);
  await chip(page, "ms", "food").click();
  await expectList(page, "ms", ["coco-food", "putih-food"]);
  await chip(page, "ms", "").click();
  await expectList(page, "ms", allIds);
});
