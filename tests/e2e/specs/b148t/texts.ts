import type { Loc } from "../b75/shelter";
import cases from "./shelterTexts.json" with { type: "json" };

export { cases };
export const directions = [["en", "ms"], ["ms", "en"]] as const;

/** The name of the person: also a common word (hope, flower) that a translation could change to Harapan or Flower. */
export const personName: Record<Loc, string> = { en: "Hope Melur", ms: "Bunga Melur" };

/** One team card as the member writes it or as a visitor reads it. */
export type Card = { name: string; role: string; text?: string };
