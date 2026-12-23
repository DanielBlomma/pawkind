import type { Locale } from "../i18n/routing";
import type { Campaign } from "./campaignTypes";
import { campaignLabels, type LabelKey } from "./campaignLabels";
import type { Animal, Shelter } from "./demoTypes";

/**
 * The public campaign data that the browse page and the campaign page show. The API gives it (plan-b20). The fixture
 * CampaignView also fits these types, so the components do not depend on the source of the data.
 */

export type CardCampaign = Pick<Campaign, "id" | "name" | "purpose" | "cause" | "target" | "raised" | "verified"> & {
  /** The adoption-wait model predicts a long wait (B-71). The API always gives it; the fixtures do not. */
  needs_extra_help?: boolean;
  /** The time (ISO) when the campaign became public (B-73). The API always gives it; the fixtures do not. */
  published_at?: string | null;
};
export type DetailCampaign = CardCampaign &
  Pick<Campaign, "verification" | "story" | "updates"> & {
    /** The language of the text of the shelter (B-66), or null for a seed campaign. The fixtures do not give it. */
    original_locale?: Locale | null;
    /** True when the text in the other language is the automatic translation (#3242). */
    translated?: boolean;
  };
export type PublicAnimal = Pick<Animal, "name" | "species" | "image">;

export interface PublicView<C extends CardCampaign = CardCampaign> {
  campaign: C;
  animal: PublicAnimal;
  shelter: Shelter;
  /** The labels of the campaign (B-73), from one server time, so the server and the browser show the same labels. */
  labels?: LabelKey[];
}

export type DetailView = PublicView<DetailCampaign>;

/** The view with the labels of its campaign at the time now (ms). Read now after the API answers (B-73). */
export function withLabels<V extends PublicView>(view: V, now: number): V {
  return { ...view, labels: campaignLabels(view.campaign, now) };
}
