import type { Loc } from "../b75/shelter";

/** The texts of the status line as the user reads them. They are fixed here, so a change of a message file fails. */
export const pixelText: Record<Loc, string> = {
  en: "The photo has too many pixels, so it was not saved. Use a smaller photo.",
  ms: "Foto ini mempunyai terlalu banyak piksel, jadi ia tidak disimpan. Gunakan foto yang lebih kecil.",
};

/** The message of before B-197: a file above 5 MB, a wrong type or a broken file. */
export const fileText: Record<Loc, string> = {
  en: "The photo was not saved. Use a JPEG, PNG or WebP photo of up to 5 MB.",
  ms: "Foto tidak disimpan. Gunakan foto JPEG, PNG atau WebP sehingga 5 MB.",
};
