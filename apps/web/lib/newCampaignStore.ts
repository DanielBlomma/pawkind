import type { DraftParts } from "./draftParts";
import { newCampaignSpecies, type NewCampaignSpecies } from "./newCampaign";

/** A new campaign in the tab (#2302). target is in MYR. The photo is a small JPEG data URL. */
export interface NewCampaign {
  id: string;
  animalName: string;
  species: NewCampaignSpecies;
  age: string;
  careNeed: string;
  target: number;
  evidenceName: string;
  evidenceType?: string; // For the API after the approval (B-22).
  photo: string;
  parts?: DraftParts; // The approved text of a published one.
  status?: "draft" | "published";
}

export const newCampaignsKey = "pawkind-new-campaigns";

function isNewCampaign(value: unknown): value is NewCampaign {
  const item = value as NewCampaign | null;
  if (typeof item !== "object" || item === null) return false;
  const texts = typeof item.id === "string" && typeof item.animalName === "string" && typeof item.photo === "string";
  return texts && newCampaignSpecies.includes(item.species) && item.photo.startsWith("data:image/");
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

/** Keeps a campaign first in the list of a dashboard (key). It throws when the storage is blocked or full. */
export function saveNewCampaign(campaign: Omit<NewCampaign, "id">, key: string): NewCampaign {
  const saved: NewCampaign = { id: crypto.randomUUID(), ...campaign };
  const list = [saved, ...parseNewCampaigns(sessionStorage.getItem(key))];
  sessionStorage.setItem(key, JSON.stringify(list));
  return saved;
}
