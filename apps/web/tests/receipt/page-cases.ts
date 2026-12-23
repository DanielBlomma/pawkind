/** The texts of the receipt in en and ms. REF is the reference of the receipt. */
export const pageCases = [
  {
    locale: "en",
    title: "Thank you for your donation",
    label: "Simulated",
    intro: "This is your simulated receipt. No real money moved, and this is not a tax receipt.",
    rows: ["Receipt reference", "REF", "Amount", "RM 20", "Campaign", "Vaccines for Milo", "Shelter", "Paws Haven KL", "Date", "16 December 2026", "Payment", "Simulated"],
    follow: "Follow this animal",
    sponsor: "Sponsor",
    copy: "Copy link",
    account: "Make an account",
    links: ["Back to the campaign", "Back to Discover"],
  },
  {
    locale: "ms",
    title: "Terima kasih atas derma anda",
    label: "Simulasi",
    intro: "Ini resit simulasi anda. Tiada wang sebenar berpindah, dan ini bukan resit cukai.",
    rows: ["Rujukan resit", "REF", "Jumlah", "RM 20", "Kempen", "Vaksin untuk Milo", "Pusat perlindungan", "Paws Haven KL", "Tarikh", "16 Disember 2026", "Pembayaran", "Simulasi"],
    follow: "Ikuti haiwan ini",
    sponsor: "Taja",
    copy: "Salin pautan",
    account: "Buat akaun",
    links: ["Kembali ke kempen", "Kembali ke Teroka"],
  },
] as const;
