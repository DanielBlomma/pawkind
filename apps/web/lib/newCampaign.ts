import { parseAmount, type AmountError } from "./donation";

/**
 * The rules and the storage of a new campaign (screen 5, 3-step campaign creation).
 * The demo has no server: a saved campaign is a Draft in the sessionStorage of the browser tab (decision #2302).
 * A reload in the same tab keeps it. A new tab does not show it. The browser removes it when the tab closes.
 */

/** The smallest and the largest funding target in MYR. A decision of Daniel (#2302). Change the limits only here. */
export const targetLimits = { min: 50, max: 50_000 } as const;

export const newCampaignSpecies = ["cat", "dog", "other"] as const;
export type NewCampaignSpecies = (typeof newCampaignSpecies)[number];

/** The verified facts of step 2, as the shelter typed them. */
export interface FactsInput {
  animalName: string;
  species: NewCampaignSpecies | "";
  /** Optional, because a shelter often does not know the age. */
  age: string;
  careNeed: string;
  target: string;
  /** One photo or PDF. It stays in the browser: the demo never sends it to a server. */
  evidence: File | null;
}

export type FileError = "required" | "type";

export interface FactsErrors {
  animalName?: "required";
  species?: "required";
  careNeed?: "required";
  target?: AmountError;
  evidence?: FileError;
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

/** A saved new campaign. Its status is always Draft. */
export interface NewCampaign {
  id: string;
  animalName: string;
  species: NewCampaignSpecies;
  age: string;
  careNeed: string;
  /** The funding target in MYR. */
  target: number;
  /** Only the name of the evidence file. The file itself is not kept. */
  evidenceName: string;
  /** A small JPEG copy of the photo as a data URL, so that sessionStorage can keep it. */
  photo: string;
}

export const newCampaignsKey = "pawkind-new-campaigns";

function isNewCampaign(value: unknown): value is NewCampaign {
  const item = value as NewCampaign | null;
  return (
    typeof item === "object" &&
    item !== null &&
    typeof item.id === "string" &&
    typeof item.animalName === "string" &&
    newCampaignSpecies.includes(item.species) &&
    typeof item.photo === "string" &&
    item.photo.startsWith("data:image/")
  );
}

/** Reads the stored new campaigns, the newest first. Text that is not a campaign list gives no campaigns. */
export function parseNewCampaigns(stored: string | null | undefined): NewCampaign[] {
  if (!stored) return [];
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value.filter(isNewCampaign) : [];
  } catch {
    return [];
  }
}

/** The stored text, or null when the browser does not allow the storage. */
export function readStoredNewCampaigns(): string | null {
  try {
    return sessionStorage.getItem(newCampaignsKey);
  } catch {
    return null;
  }
}

/** Keeps a new campaign as the first of the list. It throws when the browser does not allow the storage or it is full. */
export function saveNewCampaign(campaign: Omit<NewCampaign, "id">): NewCampaign {
  const saved: NewCampaign = { id: crypto.randomUUID(), ...campaign };
  const list = [saved, ...parseNewCampaigns(sessionStorage.getItem(newCampaignsKey))];
  sessionStorage.setItem(newCampaignsKey, JSON.stringify(list));
  return saved;
}

/** The longest side of the stored photo in pixels. It keeps the data URL small enough for sessionStorage. */
const photoSize = 640;

/** Makes a small JPEG copy of a photo as a data URL. It rejects when the browser cannot read the photo. */
export async function photoDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, photoSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}
