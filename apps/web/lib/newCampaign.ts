import { parseAmount, type AmountError } from "./donation";

/** The rules of a new campaign (screen 5). The funding target in MYR is a decision of Daniel (#2302). */
export const targetLimits = { min: 50, max: 50_000 } as const;

/** The maximum lengths of the text facts, the same as the API (services/api/app/shelter_campaigns/schemas.py). */
export const factMaxLength = { animalName: 100, age: 50, careNeed: 300 } as const;

export const newCampaignSpecies = ["cat", "dog", "other"] as const;
export type NewCampaignSpecies = (typeof newCampaignSpecies)[number];

/** The facts of step 2, as the shelter typed them. The age is optional. */
export interface FactsInput {
  animalName: string;
  species: NewCampaignSpecies | "";
  age: string;
  careNeed: string;
  target: string;
  /** One photo or PDF. It stays in the browser. */
  evidence: File | null;
}

export const emptyFacts: FactsInput = { animalName: "", species: "", age: "", careNeed: "", target: "", evidence: null };

export interface FactsErrors {
  animalName?: "required";
  species?: "required";
  careNeed?: "required";
  target?: AmountError;
  evidence?: "required" | "type";
}

export const isPhotoFile = (file: File) => file.type.startsWith("image/");
export const isEvidenceFile = (file: File) => isPhotoFile(file) || file.type === "application/pdf";

/** The errors of step 2, in the sequence of the fields. No key means no error. */
export function checkFacts(input: FactsInput): FactsErrors {
  const errors: FactsErrors = {};
  if (input.animalName.trim() === "") errors.animalName = "required";
  if (input.species === "") errors.species = "required";
  if (input.careNeed.trim() === "") errors.careNeed = "required";
  const target = parseAmount(input.target, targetLimits);
  if ("error" in target) errors.target = target.error;
  if (!input.evidence) errors.evidence = "required";
  else if (!isEvidenceFile(input.evidence)) errors.evidence = "type";
  return errors;
}
