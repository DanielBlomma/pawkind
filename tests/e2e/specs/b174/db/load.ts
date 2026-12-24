import { expect, type Page } from "@playwright/test";

/** Opens the public page of the shelter and gives each answer with a status of 400 or more, also of a CSS image. */
export async function failedLoads(page: Page, shelter: string) {
  const failed: string[] = [];
  page.on("response", (answer) => {
    if (answer.status() >= 400) failed.push(`${answer.status()} ${answer.url()}`);
  });
  await page.goto(`/en/shelter/${shelter}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  return failed;
}
