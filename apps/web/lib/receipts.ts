/**
 * The receipts of simulated donations. The API records each donation and gives the receipt. The browser tab keeps
 * it in sessionStorage until the tab closes. No personal data and no card data are kept.
 */
export { localDate, newReference, referencePattern } from "./reference";

export interface Receipt {
  /** The id of the record in the API (a uuid). */
  reference: string;
  campaignId: string;
  /** MYR */
  amount: number;
  /** The local date of the donation, as YYYY-MM-DD. */
  date: string;
  /** The proof of this tab for a claim into a donor account (B-119, lib/claimToken.ts). */
  claimToken?: string;
}

export const receiptsKey = "pawkind-receipts";

/** Reads the stored receipts. Text that is not a receipt list gives no receipts. */
export function parseReceipts(stored: string | null | undefined): Record<string, Receipt> {
  try {
    const value: unknown = JSON.parse(stored ?? "");
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, Receipt>) : {};
  } catch {
    return {};
  }
}

/** The stored text, or null when the browser does not allow the storage. */
export function readStoredReceipts(): string | null {
  try {
    return sessionStorage.getItem(receiptsKey);
  } catch {
    return null;
  }
}

/** The receipt of this reference, or undefined. */
export const storedReceipt = (receipts: Record<string, Receipt>, reference: string) =>
  Object.hasOwn(receipts, reference) ? receipts[reference] : undefined;

/** The receipt with this reference for this campaign, or undefined. */
export function findReceipt(text: string | null | undefined, reference: string, campaignId: string) {
  const receipt = storedReceipt(parseReceipts(text), reference);
  return receipt?.campaignId === campaignId ? receipt : undefined;
}
