import type { Page } from "@playwright/test";

export const api = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;

/** The claim token of the receipt in the tab storage (lib/claimToken.ts). */
export const claimTokenOf = (page: Page, reference: string): Promise<string> =>
  page.evaluate((ref) => JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")[ref].claimToken, reference);
