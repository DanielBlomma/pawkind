import type { Locale } from "../campaignText";

/** The journey text that is not a plain message: the demo campaign titles of the API and the plural and select texts. */
export const journeyText = {
  en: {
    rimau: "Eye treatment for Rimau",
    milo: "Vaccines for Milo",
    bella: "Leg surgery for Bella",
    found: "3 campaigns found for Medical care",
    lunaIs: "Luna is a cat.",
  },
  ms: {
    rimau: "Rawatan mata untuk Rimau",
    milo: "Vaksin untuk Milo",
    bella: "Pembedahan kaki untuk Bella",
    found: "3 kempen dijumpai untuk Rawatan perubatan",
    lunaIs: "Luna ialah seekor kucing.",
  },
} satisfies Record<Locale, Record<string, string>>;
