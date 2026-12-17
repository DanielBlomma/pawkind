import type { Page } from "@playwright/test";

/**
 * A receipt and a sponsorship in the sessionStorage of the tab before each page load,
 * so the receipt page, the sponsorship confirmation and the sponsor dashboard have something to show.
 */
export async function saveReceipt(page: Page) {
  await page.addInitScript(() => {
    const receipt = { reference: "SIM-PAGE-TEST", campaignId: "milo-vaccines", amount: 20, date: "2026-12-16" };
    sessionStorage.setItem("pawkind-receipts", JSON.stringify({ [receipt.reference]: receipt }));
    const parts = [
      { campaignId: "milo-vaccines", amount: 250 },
      { campaignId: "lucky-rescue", amount: 250 },
    ];
    const sponsorship = { reference: "SIM-PAGE-TEST", amount: 500, parts, date: "2026-12-17" };
    sessionStorage.setItem("pawkind-sponsorships", JSON.stringify({ [sponsorship.reference]: sponsorship }));
  });
}
