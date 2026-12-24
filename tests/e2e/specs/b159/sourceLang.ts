import { luna } from "../b12t-flow";

/** The facts of Luna with an age and a care need in the language of the saved draft. */
export const savedFacts = {
  en: { ...luna, age: "2 years", care: "Leg surgery" },
  ms: { ...luna, age: "2 tahun", care: "Pembedahan kaki" },
};
