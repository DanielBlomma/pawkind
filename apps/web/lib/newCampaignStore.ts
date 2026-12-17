import { newCampaignSpecies, type NewCampaignSpecies } from "./newCampaign";

/**
 * The saved new campaigns: Drafts in the sessionStorage of the tab (#2302). A reload keeps them, a new tab does not.
 * Only the name of the evidence file is kept. The photo is a small JPEG data URL.
 */
export interface NewCampaign {
  id: string;
  animalName: string;
  species: NewCampaignSpecies;
  age: string;
  careNeed: string;
  /** The funding target in MYR. */
  target: number;
  evidenceName: string;
  photo: string;
}

export const newCampaignsKey = "pawkind-new-campaigns";

function isNewCampaign(value: unknown): value is NewCampaign {
  const item = value as NewCampaign | null;
  if (typeof item !== "object" || item === null) return false;
  const texts = typeof item.id === "string" && typeof item.animalName === "string" && typeof item.photo === "string";
  return texts && newCampaignSpecies.includes(item.species) && item.photo.startsWith("data:image/");
}

/** The stored campaigns, the newest first. Text that is not a campaign list gives no campaigns. */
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

/** Keeps a campaign as the first of the list. It throws when the storage is not allowed or full. */
export function saveNewCampaign(campaign: Omit<NewCampaign, "id">): NewCampaign {
  const saved: NewCampaign = { id: crypto.randomUUID(), ...campaign };
  const list = [saved, ...parseNewCampaigns(sessionStorage.getItem(newCampaignsKey))];
  sessionStorage.setItem(newCampaignsKey, JSON.stringify(list));
  return saved;
}
