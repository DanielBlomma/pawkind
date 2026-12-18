import { locales } from "../pages";

export type Locale = (typeof locales)[number];
export { locales };

// The receipt of saveReceipt: SIM-PAGE-TEST, RM 20. The shared values must not contain them.
export const receiptPath = (locale: Locale) => `/${locale}/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST`;
export const privateData = /SIM-|RM|\b20\b/;

/** The texts that the donor must see, as literal strings. */
export const text = {
  en: {
    share: "Share",
    copy: "Copy link",
    copied: "Link copied.",
    byHand: "Copy the link by hand:",
    links: ["Share on WhatsApp", "Share on Facebook", "Share on X"],
    shareText: "Please support Vaccines for Milo on PawKind.",
  },
  ms: {
    share: "Kongsi",
    copy: "Salin pautan",
    copied: "Pautan disalin.",
    byHand: "Salin pautan ini sendiri:",
    links: ["Kongsi di WhatsApp", "Kongsi di Facebook", "Kongsi di X"],
    shareText: "Sila sokong Vaksin untuk Milo di PawKind.",
  },
} as const;
