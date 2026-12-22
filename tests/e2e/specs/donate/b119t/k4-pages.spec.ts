import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { logInDonor } from "../b119/account";
import { emptyAccount, texts } from "../b119/donor";
import { shot } from "./shot";

// B-119 K4 on the screen: a logged-in donor opens no shelter page and no moderator page.
const t = texts.en;

for (const width of [1280, 390]) {
  test(`${width}: a donor goes to My animals from the shelter pages, and the moderator page refuses the donor`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await logInDonor(page, await emptyAccount());
    for (const path of ["/shelters", "/shelters/demo", "/shelters/new", "/moderation/demo"]) {
      await page.goto(`/en${path}`);
      await expect(page, path).toHaveURL("/en/my-animals");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Nav.myAnimals);
    }
    await page.goto("/en/moderation");
    await expect(page.getByRole("main")).toContainText(t.Moderation.notModerator);
    await expect(page.locator(".moderation-queue, table")).toHaveCount(0);
    await expect(page.getByRole("main").getByRole("button")).toHaveText([t.Shelter.logOut]);
    await shot(page, `k4-${width}`);
  });
}
