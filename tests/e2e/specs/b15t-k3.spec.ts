import { pictures, sponsor } from "./b15t-flow";
import { expect, lines, test } from "./b15t";

// K3: the dashboard shows the amount and the public progress of each campaign as text, with the illustrative label.
test("the dashboard shows the amount and the progress as text with the label, and a reload keeps it", async ({ page }) => {
  const progress = async (id: string) => {
    await page.goto(`/en/campaigns/${id}`);
    return (await lines(page.locator(".campaign-progress-text").first()))[0];
  };
  const before = [await progress("milo-vaccines"), await progress("lucky-rescue")];
  expect(before).toEqual(["RM 120 raised of RM 500 (24%)", "RM 300 raised of RM 1,200 (25%)"]);

  await sponsor(page, "en", "milo-vaccines,lucky-rescue", "1000");
  await page.getByRole("link", { name: "Open your sponsor dashboard" }).click();
  await expect(page).toHaveURL("/en/sponsors/dashboard");
  const label = page.getByText("Illustrative – not verified impact", { exact: true });
  await expect(label).toBeVisible();
  const list = page.locator("ul.sponsor-list");
  await expect(list).toHaveAccessibleDescription("Illustrative – not verified impact");
  expect(await label.evaluate((l) => !!(l.compareDocumentPosition(document.querySelector("ul.sponsor-list")!) & 4))).toBe(true);
  const expected = [
    ["Demo", "Vaccines for Milo", "Paws Haven KL", "Your simulated amount", "RM 500", "Public progress of the campaign", before[0]],
    ["Demo", "A safe place for Lucky", "Johor Furry Friends", "Your simulated amount", "RM 500", "Public progress of the campaign", before[1]],
  ];
  const cards = async () => Promise.all((await list.locator("> li").all()).map(lines));
  expect(await cards()).toEqual(expected);
  await pictures(page, "k3");

  await page.reload();
  await expect(list.locator("> li")).toHaveCount(2);
  expect(await cards()).toEqual(expected);
  expect([await progress("milo-vaccines"), await progress("lucky-rescue")]).toEqual(before);

});
