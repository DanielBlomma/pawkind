import { expect } from "@playwright/test";

import { allOn, labels } from "./data";
import { test } from "./fixture";
import { helpPrefetch } from "./prefetch";

test.describe("K1 edge cases", () => {
  test("the browser keeps only the four choices, no category, and sends nothing", async ({ page, context }) => {
    await page.goto("/en/settings");
    await page.waitForLoadState("networkidle");
    const requests: string[] = [];
    const origin = new URL(page.url()).origin;
    page.on("request", (request) => {
      if (!helpPrefetch(request, origin)) requests.push(`${request.method()} ${request.url()}`);
    });
    for (const label of labels.en) await page.getByRole("checkbox", { name: label }).check();
    await page.getByRole("checkbox", { name: "High contrast" }).uncheck();
    await page.getByRole("checkbox", { name: "High contrast" }).check();
    await page.waitForTimeout(500);
    expect(requests).toEqual([]);

    const stored = await page.evaluate(() => ({ ...localStorage }));
    expect(stored).toEqual(allOn);
    const everything = JSON.stringify([stored, await context.cookies()]);
    expect(everything).not.toMatch(/disab|impair|blind|deaf|elder|senior|\bage\b|national|vision|hearing/i);
    for (const cookie of await context.cookies()) {
      expect(cookie.name, "a cookie holds no setting").not.toMatch(/pawkind/);
      expect(Object.values(allOn)).not.toContain(cookie.value);
    }
  });
});
