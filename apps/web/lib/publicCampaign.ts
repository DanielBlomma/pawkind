import type { Campaign } from "./campaignTypes";
import type { Animal, Shelter } from "./demoTypes";

/**
 * The public campaign data that the browse page and the campaign page show. The API gives it (plan-b20). The fixture
 * CampaignView also fits these types, so the components do not depend on the source of the data.
 */

export type CardCampaign = Pick<Campaign, "id" | "name" | "purpose" | "cause" | "target" | "raised" | "verified"> & {
  /** The adoption-wait model predicts a long wait (B-71). The API always gives it; the fixtures do not. */
  needs_extra_help?: boolean;
};
export type DetailCampaign = CardCampaign & Pick<Campaign, "verification" | "story" | "updates">;
export type PublicAnimal = Pick<Animal, "name" | "species" | "image">;

export interface PublicView<C extends CardCampaign = CardCampaign> {
  campaign: C;
  animal: PublicAnimal;
  shelter: Shelter;
}

export type DetailView = PublicView<DetailCampaign>;

/** A campaign as the API gives it: the animal and the shelter are in the campaign. */
export type ApiCampaign<C extends CardCampaign> = C & { animal: PublicAnimal; shelter: Shelter };

export function toView<C extends CardCampaign>({ animal, shelter, ...campaign }: ApiCampaign<C>): PublicView<C> {
  return { campaign: campaign as unknown as C, animal, shelter };
}
