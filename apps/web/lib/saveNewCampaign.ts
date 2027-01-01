import type { Locale } from "../i18n/routing";
import { parseNewCampaigns, type NewCampaign } from "./newCampaignStore";

/**
 * A campaign to keep. isNew: step 3 of the form has it. Then the first save adds it, and a later save also keeps the
 * facts that the shelter corrected. A campaign without an id is new too. factsLocale: the language of the facts.
 */
export type KeptCampaign = Omit<NewCampaign, "id"> & { id?: string; isNew?: boolean; factsLocale?: Locale };

/**
 * Keeps a campaign in the list of the tab (key): a new one first, a saved one in its place. It throws when the storage is
 * blocked or full, or when the saved one is gone.
 */
export function saveNewCampaign(draft: KeptCampaign, key: string): NewCampaign {
  const { id = crypto.randomUUID(), isNew = !draft.id, ...campaign } = draft;
  const list = parseNewCampaigns(sessionStorage.getItem(key));
  const known = list.some((item) => item.id === id);
  if (!known && !isNew) throw new Error("No campaign to save");
  const saved: NewCampaign = { id, ...campaign };
  const next = known ? list.map((item) => (item.id === id ? saved : item)) : [saved, ...list];
  sessionStorage.setItem(key, JSON.stringify(next));
  return saved;
}
