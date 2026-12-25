import type { Locale } from "../i18n/routing";
import { storedSpecies, type StoredSpecies } from "./campaignSpecies";
import { isSavedParts, type DraftParts } from "./draftParts";

/**
 * A new campaign of the tab of a shelter, or of the demo store. target: MYR. photo: a JPEG data URL. parts and locale: the
 * text of the shelter and its language, or none while the text is the template.
 */
export interface NewCampaign {
  id: string;
  animalName: string;
  species: StoredSpecies;
  age: string;
  careNeed: string;
  target: number;
  evidenceName: string;
  evidenceType?: string; // For the API (B-22).
  photo: string;
  photoSha256?: string; // B-33
  parts?: DraftParts;
  locale?: Locale;
}

/** The sessionStorage key of the drafts of an own shelter that waits for review (B-62). */
export const ownDraftsKey = (shelterId: string) => `pawkind-new-campaigns-${shelterId}`;

export function isNewCampaign(value: unknown): value is NewCampaign {
  const item = value as NewCampaign | null;
  if (typeof item !== "object" || item === null) return false;
  const texts = typeof item.id === "string" && typeof item.animalName === "string" && typeof item.photo === "string";
  return texts && isSavedParts(item.parts) && storedSpecies.includes(item.species) && item.photo.startsWith("data:image/");
}

/** The stored campaigns, newest first. Bad text gives none. */
export function parseNewCampaigns(stored: string | null | undefined): NewCampaign[] {
  if (!stored) return [];
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value.filter(isNewCampaign) : [];
  } catch {
    return [];
  }
}

/** The stored text, or null if the browser blocks it. */
export function readStoredNewCampaigns(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
