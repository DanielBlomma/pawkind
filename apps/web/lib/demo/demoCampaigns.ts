import type { Locale } from "../../i18n/routing";
import { checkParts, trimParts, type DraftParts } from "../draftParts";
import type { NewCampaign } from "../newCampaignStore";
import { changeDemo, readDemo, writeDemo } from "./demoStore";
import type { DemoCampaign } from "./demoTypes";

/**
 * Keeps a new demo campaign as a Draft, the first of the list. factsLocale: the page language of the facts. Each action
 * rejects when the storage fails.
 */
export const addDemoCampaign = (draft: Omit<NewCampaign, "id">, factsLocale: Locale) =>
  changeDemo(() => {
    const data = readDemo();
    const createdAt = new Date().toISOString();
    const saved: DemoCampaign = { ...draft, id: crypto.randomUUID(), status: "draft", createdAt, factsLocale };
    writeDemo({ ...data, campaigns: [saved, ...data.campaigns] });
    return saved;
  });

/**
 * Sends a Draft or a Rejected campaign with its text to the demo moderator: Waiting for review. locale: the language of
 * the page at the first send; a later send keeps it.
 */
export function sendDemoCampaign(id: string, parts: DraftParts, locale: Locale) {
  return changeDemo(() => {
    if (Object.keys(checkParts(parts)).length > 0) throw new Error("The draft has a part that is not valid");
    const data = readDemo();
    const found = data.campaigns.find((item) => item.id === id);
    if (found?.status !== "draft" && found?.status !== "rejected") throw new Error("No campaign to send");
    const review = { status: "waiting" as const, locale: found.locale ?? locale, reason: undefined, reasonLocale: undefined };
    const sent: DemoCampaign = { ...found, ...review, parts: trimParts(parts) };
    writeDemo({ ...data, campaigns: data.campaigns.map((item) => (item.id === id ? sent : item)) });
  });
}
