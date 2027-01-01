import type { Locale } from "../../i18n/routing";
import type { KeptCampaign } from "../saveNewCampaign";
import { changeDemo, readDemo, writeDemo } from "./demoStore";
import type { DemoCampaign } from "./demoTypes";
import { dropUnsaved } from "./unsavedDemo";

/** The Draft or the Rejected campaign of the store, with the facts of the form when step 3 has it (isNew), or a new Draft. */
function toEdit(found: DemoCampaign | undefined, id: string, draft: KeptCampaign, page: Locale): DemoCampaign {
  const { isNew = !draft.id, factsLocale = page, ...facts } = draft;
  if (!found && isNew) return { ...facts, id, status: "draft", createdAt: new Date().toISOString(), factsLocale };
  if (found?.status !== "draft" && found?.status !== "rejected") throw new Error("No campaign to edit");
  return isNew ? { ...found, ...facts, id } : found;
}

/**
 * One change of a campaign in the store: a new campaign is the first of the list, a saved one keeps its place. The tab
 * then drops its unsaved campaign. It rejects when the storage fails.
 */
export function keepDemoCampaign(draft: KeptCampaign, locale: Locale, change: (campaign: DemoCampaign) => DemoCampaign) {
  return changeDemo(() => {
    const data = readDemo();
    const { id = crypto.randomUUID() } = draft;
    const found = data.campaigns.find((item) => item.id === id);
    const saved = change(toEdit(found, id, draft, locale));
    const campaigns = found ? data.campaigns.map((item) => (item === found ? saved : item)) : [saved, ...data.campaigns];
    writeDemo({ ...data, campaigns });
    dropUnsaved(id);
    return saved;
  });
}
