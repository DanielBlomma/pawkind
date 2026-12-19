/** The browse cases of K2: the type-of-help chip (B-59), the API parameter and the campaigns that must show. */
export type Case = {
  name: string;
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
  { name: "medical", cause: "medical", ...both(["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"]) },
  { name: "food", cause: "food", ...both(["coco-food", "putih-food"]) },
  { name: "sterilisation", cause: "sterilisation", ...both(["oyen-sterilisation", "max-sterilisation"]) },
  { name: "rescue", cause: "rescue", ...both(["lucky-rescue"]) },
];
