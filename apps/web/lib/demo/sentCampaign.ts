import type { Locale } from "../../i18n/routing";
import type { QueueCampaign } from "../moderation";
import { demoShelter } from "../shelterDashboard";
import type { DemoCampaign } from "./demoTypes";

/**
 * A campaign that the demo shelter sent, as an item of the review queue, with the same facts as a campaign of an own
 * shelter in the API: no verification source, and no type of help until the approval (#3244). page: the page language.
 */
export function sentCampaign(campaign: DemoCampaign, page: Locale): QueueCampaign {
  const { id, animalName, species, target, parts, locale = page } = campaign;
  const text = (value = "") => ({ [locale]: value });
  return {
    id,
    status: "in_review",
    name: text(parts?.title),
    shelter: { id: demoShelter.id, name: demoShelter.name },
    animal: { name: animalName, species },
    cause: null,
    target,
    purpose: text(parts?.need),
    verification: null,
    story: text(parts?.story),
    evidence: [{ uri: campaign.evidenceName, content_type: campaign.evidenceType ?? "", has_file: false, created_at: campaign.createdAt }],
    reports: [],
    duplicates: [],
  };
}
