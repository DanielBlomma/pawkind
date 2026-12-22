/** The texts of B-54 in each language, as literal strings, so a run on old code fails on the page. */
export const texts = {
  en: {
    bella: "Leg surgery for Bella",
    donate: "Donate to Bella",
    other: "Another amount",
    field: "Amount in RM",
    continue: "Continue to check",
    confirm: "I have paid (simulated)",
    receipt: "Thank you for your donation",
    needs: "Why it shows: Medical care, and it still needs ",
    sponsor: "Confirm simulated sponsorship",
    dashboard: "Open your sponsor dashboard",
    // The old Demo box at the end of Discover.
    oldBox: "Help an animal in a few steps",
    oldButton: /simulated\)/,
    oldRaised: "Raised: RM",
  },
  ms: {
    bella: "Pembedahan kaki untuk Bella",
    donate: "Derma kepada Bella",
    other: "Jumlah lain",
    field: "Jumlah dalam RM",
    continue: "Teruskan untuk semak",
    confirm: "Saya sudah bayar (simulasi)",
    receipt: "Terima kasih atas derma anda",
    needs: "Sebab ia ditunjukkan: Rawatan perubatan, dan ia masih memerlukan ",
    sponsor: "Sahkan tajaan simulasi",
    dashboard: "Buka papan pemuka penaja anda",
    oldBox: "Bantu haiwan dalam beberapa langkah",
    oldButton: /simulasi\)/,
    oldRaised: "Terkumpul: RM",
  },
} as const;

export type Locale = keyof typeof texts;
export const locales = ["en", "ms"] as const;
