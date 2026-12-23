import { localDate } from "./reference";
import { parseReceipts, receiptsKey, storedReceipt, type Receipt } from "./receipts";

/** Keeps one receipt. A second save of the same donation keeps no copy. Another donation or no storage throws. */
export function saveReceipt(reference: string, donation: Pick<Receipt, "campaignId" | "amount" | "claimToken">, moment = new Date()) {
  const receipts = parseReceipts(sessionStorage.getItem(receiptsKey));
  const old = storedReceipt(receipts, reference);
  if (old?.campaignId === donation.campaignId && old.amount === donation.amount) return old;
  if (old) throw new Error(`The reference ${reference} belongs to another donation`);
  receipts[reference] = { reference, ...donation, date: localDate(moment) };
  sessionStorage.setItem(receiptsKey, JSON.stringify(receipts));
  return receipts[reference];
}
