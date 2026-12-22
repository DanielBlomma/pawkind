import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { donate } from "../../b53t/db/discover";
import { visits } from "./visits";

// B-72 T2: a card, Donate, a donation and Share or Copy link each add one anonymous event of the tab.
test("B-72 the events of one tab reach the API with no IP address and no user agent", async ({ page }) => {
  const agent = await page.evaluate(() => navigator.userAgent);
  await page.goto("/en");
  const card = page.locator("#campaigns .browse-card").filter({ hasText: "Milo" }).getByRole("link");
  await card.click();
  await expect(page).toHaveURL(/\/en\/campaigns\/milo-vaccines$/);
  await donate(page, "milo-vaccines", "Milo", "RM 20");
  await page.getByRole("main").getByRole("button", { name: /^(Share|Copy link)$/ }).click();
  const session = await page.evaluate(() => sessionStorage.getItem("pawkind-visit"));
  expect(session).toMatch(/^[0-9a-f-]{36}$/);

  // The API writes an event after its answer, so the test waits for the last one.
  await expect.poll(() => visits(session!).rows.length).toBe(4);
  const { rows, all } = visits(session!);
  // The Desktop Chrome device sends a normal Chrome user agent. The e2e API has no salt, so no IP hash.
  expect(rows).toEqual([
    ["click", "milo-vaccines", null, "browser", null],
    ["click", "milo-vaccines", null, "browser", null],
    ["donation", "milo-vaccines", 20, "browser", null],
    ["share", "milo-vaccines", null, "browser", null],
  ]);
  expect(all).not.toContain(agent);
  expect(all).not.toContain("127.0.0.1");
});
