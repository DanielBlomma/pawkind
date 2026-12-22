/** The texts of the B-54 tester specs in each language, as literal strings, so a run on old code fails on the page. */
export const texts = {
  en: {
    donateTo: "Donate to ",
    other: "Another amount",
    field: "Amount in RM",
    continue: "Continue to check",
    confirm: "I have paid (simulated)",
    receipt: "Thank you for your donation",
    forSponsors: "For sponsors",
    sponsor: "Confirm simulated sponsorship",
    dashboard: "Open your sponsor dashboard",
    loadError: "Sorry, we cannot show the campaigns now.",
    tryAgain: "Try again",
    // The old Demo box at the end of Discover: its fixed amount and its result after the RM 20 button.
    oldRaised: "Raised: RM",
    oldResult: "Simulated donation",
  },
  ms: {
    donateTo: "Derma kepada ",
    other: "Jumlah lain",
    field: "Jumlah dalam RM",
    continue: "Teruskan untuk semak",
    confirm: "Saya sudah bayar (simulasi)",
    receipt: "Terima kasih atas derma anda",
    forSponsors: "Untuk penaja",
    sponsor: "Sahkan tajaan simulasi",
    dashboard: "Buka papan pemuka penaja anda",
    loadError: "Maaf, kami tidak dapat menunjukkan kempen sekarang.",
    tryAgain: "Cuba lagi",
    oldRaised: "Terkumpul: RM",
    oldResult: "Derma simulasi",
  },
} as const;

export type Locale = keyof typeof texts;
export const locales = ["en", "ms"] as const;
