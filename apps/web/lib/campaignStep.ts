import { fetchCampaign } from "./campaignApi";
import { findCampaignView } from "./campaigns";
import type { Animal } from "./demoTypes";
import type { CardCampaign, PublicView } from "./publicCampaign";

/**
 * The campaign of a step after the campaign page: donate, review, receipt and sponsor. The animal id is the id that the
 * Follow of this browser keeps (lib/follows.ts).
 */
export interface StepView {
  campaign: CardCampaign;
  animal: Pick<Animal, "id" | "name">;
  shelter: PublicView["shelter"];
}

/**
 * The campaign of a step, or null when the page shows its load error. The API decides if the campaign is public. When it
 * does not answer, a demo campaign keeps its steps. The proxy gives the 404 page for an unknown campaign, so a 404 here
 * (the campaign closed after the check of the proxy) is also a load error, as on the campaign page.
 */
export async function fetchStepView(id: string): Promise<StepView | null> {
  const view = await fetchCampaign(id);
  if (view === "not-found") return null;
  const demo = findCampaignView(id);
  if (!view) return demo ?? null;
  // The browser keeps a short id for a demo animal, for example "milo". The API gives a UUID for the same animal.
  return { ...view, animal: { ...view.animal, id: demo?.animal.id ?? view.animal.id } };
}
