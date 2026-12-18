/** The browse cases of K2: what the user does, the API parameters and the campaigns that must show. */
export type Case = {
  name: string;
  q?: string;
  species?: string;
  location?: string;
  cause?: string;
  en: string[];
  ms: string[];
};

const all = [
  "milo-vaccines",
  "bella-leg-surgery",
  "coco-food",
  "lucky-rescue",
  "oyen-sterilisation",
  "putih-food",
  "rimau-eye-treatment",
  "max-sterilisation",
];
const both = (slugs: string[]) => ({ en: slugs, ms: slugs });

export const cases: Case[] = [
  { name: "all", ...both(all) },
  { name: "spaces", q: "   ", ...both(all) },
  { name: "search", q: "VAKS", en: [], ms: ["milo-vaccines"] },
  { name: "search-en", q: "vaccines", en: ["milo-vaccines"], ms: [] },
  { name: "none", q: "zebra", ...both([]) },
  { name: "percent", q: "%", ...both([]) },
  { name: "quote", q: "'", en: all.filter((slug) => slug !== "coco-food"), ms: [] },
  { name: "species", species: "rabbit", ...both(["coco-food", "putih-food"]) },
  { name: "location", location: "penang", ...both(["coco-food", "rimau-eye-treatment"]) },
  { name: "cause", cause: "sterilisation", ...both(["oyen-sterilisation", "max-sterilisation"]) },
  { name: "two", species: "dog", location: "kuala-lumpur", ...both(["max-sterilisation"]) },
  { name: "three", species: "cat", location: "selangor", cause: "sterilisation", ...both(["oyen-sterilisation"]) },
  { name: "filter-search", q: "paws", cause: "medical", ...both(["milo-vaccines"]) },
  { name: "filter-search-ms", q: "bulan", cause: "food", en: [], ms: ["coco-food", "putih-food"] },
];
