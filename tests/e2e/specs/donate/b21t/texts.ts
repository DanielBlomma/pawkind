/** The texts of the donor in each language, as literal strings, so a run on old code fails on the page. */
export const texts = {
  en: {
    medical: "Medical care",
    three: "3 campaigns found for Medical care",
    milo: "Vaccines for Milo",
    donate: "Donate to Milo",
    other: "Another amount",
    field: "Amount in RM",
    continue: "Continue to check",
    confirm: "I have paid (simulated)",
    title: "Thank you for your donation",
    notice: "Simulated payment – no real money moves",
    payment: "Payment",
    simulated: "Simulated",
    campaign: "Back to the campaign",
    discover: "Back to Discover",
    toAmount: "Back to the amount",
    rejected: "We could not record this donation. No money moved. Go back to the amount and try again.",
    unavailable: "We cannot reach the demo server now. No money moved. Try again, or go back to the amount.",
  },
  ms: {
    medical: "Rawatan perubatan",
    three: "3 kempen dijumpai untuk Rawatan perubatan",
    milo: "Vaksin untuk Milo",
    donate: "Derma kepada Milo",
    other: "Jumlah lain",
    field: "Jumlah dalam RM",
    continue: "Teruskan untuk semak",
    confirm: "Saya sudah bayar (simulasi)",
    title: "Terima kasih atas derma anda",
    notice: "Pembayaran simulasi – tiada wang sebenar berpindah",
    payment: "Pembayaran",
    simulated: "Simulasi",
    campaign: "Kembali ke kempen",
    discover: "Kembali ke Teroka",
    toAmount: "Kembali ke jumlah",
    rejected: "Kami tidak dapat merekodkan derma ini. Tiada wang berpindah. Kembali ke jumlah dan cuba lagi.",
    unavailable: "Kami tidak dapat menghubungi pelayan demo sekarang. Tiada wang berpindah. Cuba lagi, atau kembali ke jumlah.",
  },
} as const;


export type Locale = keyof typeof texts;
