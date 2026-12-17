/**
 * The receipts of simulated donations. The prototype has no server, so the receipts are local state:
 * the sessionStorage of the browser tab. A reload, a language change and a bookmark in the same tab keep a receipt.
 * The browser removes the receipts when the tab closes. No real payment and no personal data are kept.
 */
export interface Receipt {
  /** For example "SIM-7KQ4-M2XD". The prefix SIM shows that the donation is simulated. */
  reference: string;
  campaignId: string;
  /** The amount in MYR. */
  amount: number;
  /** The date of the donation in the time zone of the browser, as YYYY-MM-DD. */
  date: string;
}

export const receiptsKey = "pawkind-receipts";

/** Letters and digits without 0, O, 1 and I, so that a person can read the reference without errors. */
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function newReference(): string {
  const values = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
  return `SIM-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

/** The local date of a moment as YYYY-MM-DD. */
export function localDate(moment: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`;
}

/** Reads the stored receipts. Text that is not a receipt list gives no receipts. */
export function parseReceipts(stored: string | null | undefined): Record<string, Receipt> {
  if (!stored) return {};
  try {
    const value: unknown = JSON.parse(stored);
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

export const referencePattern = /^SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;

type Donation = Pick<Receipt, "campaignId" | "amount">;

const sameDonation = (receipt: Receipt, donation: Donation) =>
  receipt.campaignId === donation.campaignId && receipt.amount === donation.amount;

function storedReceipt(receipts: Record<string, Receipt>, reference: string): Receipt | undefined {
  return Object.hasOwn(receipts, reference) ? receipts[reference] : undefined;
}

/**
 * The reference of one confirmation. The review URL keeps it, so a reload or a second try uses the same reference.
 * A reference from the URL is used when no receipt has it, or when its receipt is the same donation. Else a new one starts.
 */
export function confirmationReference(stored: string | null | undefined, fromUrl: string | null, donation: Donation): string {
  if (fromUrl && referencePattern.test(fromUrl)) {
    const receipt = storedReceipt(parseReceipts(stored), fromUrl);
    if (!receipt || sameDonation(receipt, donation)) return fromUrl;
  }
  return newReference();
}

/**
 * Keeps the receipt of one confirmation. When the reference has a receipt for the same donation, it returns that receipt
 * and keeps no second one. It throws when the reference belongs to another donation, or when the browser does not allow the storage.
 */
export function saveReceipt(reference: string, donation: Donation, moment = new Date()): Receipt {
  const receipts = parseReceipts(sessionStorage.getItem(receiptsKey));
  const existing = storedReceipt(receipts, reference);
  if (existing) {
    if (sameDonation(existing, donation)) return existing;
    throw new Error(`The reference ${reference} belongs to another donation`);
  }
  const receipt: Receipt = { reference, ...donation, date: localDate(moment) };
  receipts[reference] = receipt;
  sessionStorage.setItem(receiptsKey, JSON.stringify(receipts));
  return receipt;
}

/** The receipt with this reference for this campaign, or undefined. */
export function findReceipt(stored: string | null | undefined, reference: string, campaignId: string): Receipt | undefined {
  const receipt = storedReceipt(parseReceipts(stored), reference);
  return receipt?.campaignId === campaignId ? receipt : undefined;
}
