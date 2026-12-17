import { pictures, sponsor } from "./b15t-flow";
import { expect, rows, test } from "./b15t";

// K2: the confirmation shows the visible label Simulated in the notice and in the Payment row.
const t = {
  en: { label: "Simulated", payment: "Payment", title: "Thank you for your sponsorship" },
  ms: { label: "Simulasi", payment: "Pembayaran", title: "Terima kasih atas tajaan anda" },
};

for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: the sponsorship confirmation shows the label ${t[locale].label}`, async ({ page }) => {
    await sponsor(page, locale, "milo-vaccines,lucky-rescue", "300");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t[locale].title);
    const label = page.locator(".donate-notice .demo-label");
    await expect(label).toBeVisible();
    await expect(label).toHaveText(t[locale].label);
    expect((await rows(page))[2]).toEqual([t[locale].payment, t[locale].label]);
    await pictures(page, locale === "en" ? "k2" : "k2-ms");
  });
}

test("without a selected campaign there is no confirmation", async ({ page }) => {
  await page.goto("/en/sponsors/review?amount=500");
  await expect(page).toHaveURL("/en/sponsors");
  await expect(page.getByRole("button", { name: "Confirm simulated sponsorship" })).toHaveCount(0);
  await page.goto("/en/sponsors/confirmation?ref=SIM-NONE-NONE");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("We cannot find this sponsorship");
  await expect(page.getByText("Thank you for your sponsorship")).toHaveCount(0);
  await expect(page.locator(".donate-summary")).toHaveCount(0);
});
