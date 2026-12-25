import type { Locale } from "../../i18n/routing";
import type { KeptCampaign } from "../saveNewCampaign";
import { changeDemo, readDemo, writeDemo } from "./demoStore";
import type { DemoCampaign, DemoData } from "./demoTypes";

/** The Draft or the Rejected campaign with this id in the store. Without an id, a new Draft in the page language. */
function toEdit({ campaigns }: DemoData, { id, ...draft }: KeptCampaign, factsLocale: Locale): DemoCampaign {
  if (!id) return { ...draft, id: crypto.randomUUID(), status: "draft", createdAt: new Date().toISOString(), factsLocale };
  const found = campaigns.find((item) => item.id === id);
  if (found?.status !== "draft" && found?.status !== "rejected") throw new Error("No campaign to edit");
  return found;
}

/**
 * One change of a campaign in the store: a new campaign is the first of the list, a saved one keeps its place. It rejects
 * when the storage fails.
 */
export function keepDemoCampaign(draft: KeptCampaign, page: Locale, change: (campaign: DemoCampaign) => DemoCampaign) {
  return changeDemo(() => {
    const data = readDemo();
    const saved = change(toEdit(data, draft, page));
    const campaigns = draft.id ? data.campaigns.map((item) => (item.id === draft.id ? saved : item)) : [saved, ...data.campaigns];
    writeDemo({ ...data, campaigns });
    return saved;
  });
}
