import { rm } from "./en";

/** The texts of /ms, as literal strings (see en.ts). */
export const ms = {
  legend: "Pilih jumlah",
  other: "Jumlah lain",
  field: "Jumlah dalam RM",
  hint: `Dari ${rm("5")} hingga ${rm("10,000")}, contohnya 25 atau 25.50`,
  continue: "Teruskan untuk semak",
  choose: "Pilih jumlah, atau pilih Jumlah lain dan masukkannya",
  required: "Masukkan jumlah dalam RM",
  format: "Masukkan jumlah sebagai nombor, contohnya 25 atau 25.50",
  comma: "Gunakan titik untuk sen, contohnya 25.50",
  min: `Jumlah terlalu kecil. Masukkan jumlah dari ${rm("5")} hingga ${rm("10,000")}`,
  max: `Jumlah terlalu besar. Masukkan jumlah dari ${rm("5")} hingga ${rm("10,000")}`,
  reviewTitle: "Semak derma anda",
  terms: ["Jumlah", "Kempen", "Pusat perlindungan"],
  change: "Tukar jumlah",
  back: "Kembali ke jumlah",
  confirm: "Saya sudah bayar (simulasi)",
  receipt: "Terima kasih atas derma anda",
  noticeTitle: "Pembayaran simulasi – tiada wang sebenar berpindah",
  simulated: "Simulasi",
  noticeText: "Anda tidak perlu akaun. Demo ini tidak pernah meminta butiran kad.",
  account: { title: "Ikuti perkembangan Milo", fields: ["E-mel", "Kata laluan"], submit: "Buat akaun" },
} as const;
