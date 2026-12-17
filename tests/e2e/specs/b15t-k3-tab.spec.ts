import { pictures, sponsor } from "./b15t-flow";
import { expect, test } from "./b15t";

// K3: a sponsorship stays in its browser tab. A new tab with the typed address shows the empty dashboard.
test("after a sponsorship in one tab, the dashboard in a new tab has no sponsorship", async ({ page, context }) => {
  await sponsor(page, "en", "putih-food", "200");
  await page.goto("/en/sponsors/dashboard");
  await expect(page.locator(".sponsor-list > li")).toHaveCount(1);

  const tab = await context.newPage();
  await tab.goto("/en/sponsors/dashboard");
  await expect(tab.getByRole("heading", { level: 1 })).toHaveText("Your sponsor dashboard");
  await expect(tab.getByText("This browser tab has no simulated sponsorship.", { exact: false })).toBeVisible();
  await expect(tab.locator(".sponsor-list")).toHaveCount(0);
  await expect(tab.getByText("Illustrative – not verified impact")).toHaveCount(0);
  await tab.getByRole("link", { name: "Find campaigns to sponsor" }).click();
  await expect(tab).toHaveURL("/en/sponsors");
  await tab.goBack();
  await pictures(tab, "k3-new-tab");
});
