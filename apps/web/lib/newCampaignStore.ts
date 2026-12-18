import type { DraftParts } from "./draftParts";
import { newCampaignSpecies, type NewCampaignSpecies } from "./newCampaign";

/** The new campaigns in the sessionStorage of the tab (#2302). The photo is a small JPEG data URL. */
export interface NewCampaign {
  id: string;
  animalName: string;
  species: NewCampaignSpecies;
  age: string;
  careNeed: string;
  /** In MYR. */
  target: number;
  evidenceName: string;
  photo: string;
  /** The approved text of a published campaign. */
  parts?: DraftParts;
  status?: "draft" | "published";
}

/** The key of the demo shelter. A logged-in member has its own key (lib/dashboardScope.ts). */
export const newCampaignsKey = "pawkind-new-campaigns";

function isNewCampaign(value: unknown): value is NewCampaign {
  const item = value as NewCampaign | null;
  if (typeof item !== "object" || item === null) return false;
  const texts = typeof item.id === "string" && typeof item.animalName === "string" && typeof item.photo === "string";
  return texts && newCampaignSpecies.includes(item.species) && item.photo.startsWith("data:image/");
}

/** The stored campaigns, the newest first. Bad text gives no campaigns. */
export function parseNewCampaigns(stored: string | null | undefined): NewCampaign[] {
  if (!stored) return [];
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value.filter(isNewCampaign) : [];
  } catch {
    return [];
  }
}

/** The stored text of the key, or null when the browser does not allow it. */
export function readStoredNewCampaigns(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Keeps a campaign as the first of the list. It throws when the storage is blocked or full. */
export function saveNewCampaign(campaign: Omit<NewCampaign, "id">, key: string): NewCampaign {
  const saved: NewCampaign = { id: crypto.randomUUID(), ...campaign };
  const list = [saved, ...parseNewCampaigns(sessionStorage.getItem(key))];
  sessionStorage.setItem(key, JSON.stringify(list));
  return saved;
}
