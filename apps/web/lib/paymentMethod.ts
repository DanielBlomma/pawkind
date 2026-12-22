/** The simulated payment methods of a donation, with the same values as the API. DuitNow QR is first and the default. */
export const paymentMethods = ["duitnow_qr", "card"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

/** The method in a review URL. A missing or unknown value gives the default, DuitNow QR. */
export const parseMethod = (value: unknown): PaymentMethod => (value === "card" ? "card" : "duitnow_qr");

/**
 * The text in the demo QR code: a demo text and the PawKind reference of the campaign, nothing more.
 * Never put a DuitNow payload, bank data or a merchant id in it: no real money moves (#2107).
 */
export const demoQrText = (campaignId: string) => `PawKind demo - not a payment. Ref: PAWKIND-${campaignId}`;
