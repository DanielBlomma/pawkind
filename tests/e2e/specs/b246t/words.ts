export const words = {
  en: {
    legend: "Select one campaign or more",
    hint: "This web app splits the amount as evenly as possible, in whole sen, over the campaigns that you select.",
    old: "The amount splits in equal parts over the campaigns that you select.",
    amount: "Amount in RM",
    next: "Continue to check",
    review: "Check your sponsorship",
    total: "Total",
  },
  ms: {
    legend: "Pilih satu kempen atau lebih",
    hint: "Aplikasi web ini membahagikan jumlah itu sama rata sedapat mungkin, dalam unit satu sen, antara kempen yang anda pilih.",
    old: "Jumlah dibahagi sama rata antara kempen yang anda pilih.",
    amount: "Jumlah dalam RM",
    next: "Teruskan untuk semak",
    review: "Semak tajaan anda",
    total: "Jumlah keseluruhan",
  },
} as const;
export type Loc = keyof typeof words;
export const views = (["en", "ms"] as const).flatMap((locale) => ([1280, 390] as const).map((width) => ({ locale, width })));
