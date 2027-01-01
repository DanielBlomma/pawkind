import { expect, rows, test } from "./b15t";

// K1: a portfolio of all 7 open campaigns. RM 100 (10,000 sen) does not split evenly in 7 parts.
const sen = (text: string) => Math.round(Number(text.replace(/[^\d.]/g, "")) * 100);

function checkParts(table: string[][]) {
  const parts = table.slice(0, -1).map(([, value]) => sen(value));
  expect(parts).toHaveLength(7);
  expect(parts.reduce((a, b) => a + b, 0)).toBe(10_000);
  expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(1);
  expect(table.at(-1)).toEqual(["Jumlah keseluruhan", "RM 100"]);
}

test("in ms, a portfolio of 7 campaigns splits RM 100 as evenly as possible, and the sum is RM 100 on each page", async ({ page }) => {
  await page.goto("/ms/sponsors");
  await expect(page.getByRole("main").getByRole("button").last()).toBeEnabled(); // Enabled after hydration.
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await expect(page.getByText("7 kempen dipilih")).toBeVisible();
  await page.getByRole("textbox", { name: "Jumlah dalam RM" }).fill("100");
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Semak tajaan anda");
  checkParts(await rows(page));
  await page.getByRole("button", { name: "Sahkan tajaan simulasi" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terima kasih atas tajaan anda");
  checkParts((await rows(page)).slice(3));

  await page.getByRole("link", { name: "Buka papan pemuka penaja anda" }).click();
  await expect(page.locator(".sponsor-list > li")).toHaveCount(7);
  const amounts = await page.locator(".sponsor-list dd:not(.sponsor-progress)").allInnerTexts();
  const dashboard = amounts.map(sen);
  expect(dashboard.reduce((a, b) => a + b, 0)).toBe(10_000);
  expect(Math.max(...dashboard) - Math.min(...dashboard)).toBeLessThanOrEqual(1);
});
