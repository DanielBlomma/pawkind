import type { Loc } from "../b75/shelter";

/** The approved words of the note on the page in each language, for a text in the other language (not from the app). */
export const words: Record<Loc, { translated: string; link: string; originalOnly: string }> = {
  en: {
    translated: "Translated automatically from Bahasa Melayu.",
    link: "Read the original text in Bahasa Melayu",
    originalOnly: "This text is in Bahasa Melayu, the original language. The automatic translation is not available.",
  },
  ms: {
    translated: "Diterjemah secara automatik daripada English.",
    link: "Baca teks asal dalam English",
    originalOnly: "Teks ini dalam English, bahasa asalnya. Terjemahan automatik tidak tersedia.",
  },
};
