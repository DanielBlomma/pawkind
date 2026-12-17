import { test } from "../consoleErrors";
import { allIds, expectList, search, select } from "./steps";

test("K2 /ms the search finds the Malay text and the count is in Malay", async ({ page }) => {
  await page.goto("/ms");
  await expectList(page, "ms", allIds);
  await search(page, "ms").fill("VAKSIN");
  await expectList(page, "ms", ["milo-vaccines"]);
  await search(page, "ms").fill("");
  await select(page, "ms", "causeLabel").selectOption("food");
  await expectList(page, "ms", ["coco-food", "putih-food"]);
});
