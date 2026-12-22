import { screen } from "@testing-library/react";

/** The texts of the review page in en and ms, word for word. formatMoney puts a no-break space after RM. */
export const reviewCases = [
  {
    locale: "en",
    title: "Check your donation",
    rows: ["Amount", "RM 25.50", "Change the amount", "Campaign", "Vaccines for Milo", "Shelter", "Paws Haven KL"],
    back: "Back to the amount",
    legend: "Payment method",
    methods: ["DuitNow QR", "Simulated card"],
    label: "Simulated – do not scan, no real money moves",
    qr: "Demo QR code for RM\u00a025.50 to Vaccines for Milo. It is not a real payment code.",
    paid: "I have paid (simulated)",
    confirm: "Confirm simulated donation",
  },
  {
    locale: "ms",
    title: "Semak derma anda",
    rows: ["Jumlah", "RM 25.50", "Tukar jumlah", "Kempen", "Vaksin untuk Milo", "Pusat perlindungan", "Paws Haven KL"],
    back: "Kembali ke jumlah",
    legend: "Kaedah pembayaran",
    methods: ["DuitNow QR", "Kad simulasi"],
    label: "Simulasi – jangan imbas, tiada wang sebenar berpindah",
    qr: "Kod QR demo untuk RM\u00a025.50 kepada Vaksin untuk Milo. Ini bukan kod pembayaran sebenar.",
    paid: "Saya sudah bayar (simulasi)",
    confirm: "Sahkan derma simulasi",
  },
] as const;

export const checked = () => screen.getAllByRole("radio").map((radio) => (radio as HTMLInputElement).checked);
export const buttons = () => screen.getAllByRole("button").map((button) => button.textContent);
