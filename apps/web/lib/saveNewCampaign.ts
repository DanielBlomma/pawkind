import { parseNewCampaigns, type NewCampaign } from "./newCampaignStore";

/** A campaign to keep. Without an id it is a new one. */
export type KeptCampaign = Omit<NewCampaign, "id"> & { id?: string };

/**
 * Keeps a campaign in the list of the tab (key): a new one first, a saved one in its place. It throws when the storage is
 * blocked or full, or when the saved one is gone.
 */
export function saveNewCampaign({ id, ...campaign }: KeptCampaign, key: string): NewCampaign {
  const list = parseNewCampaigns(sessionStorage.getItem(key));
  if (id && !list.some((item) => item.id === id)) throw new Error("No campaign to save");
  const saved: NewCampaign = { id: id ?? crypto.randomUUID(), ...campaign };
  const next = id ? list.map((item) => (item.id === id ? saved : item)) : [saved, ...list];
  sessionStorage.setItem(key, JSON.stringify(next));
  return saved;
}
