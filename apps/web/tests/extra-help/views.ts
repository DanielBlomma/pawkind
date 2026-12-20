import type { DetailView } from "../../lib/publicCampaign";
import { apiView } from "../api-pages/apiView";

/** A copy of the API test campaign with another id and the label flag of the adoption-wait model. */
export const view = (id: string, needs_extra_help?: boolean): DetailView => ({
  ...apiView,
  campaign: { ...apiView.campaign, id, name: { en: `Name ${id}`, ms: `Nama ${id}` }, needs_extra_help },
});

export const label = { en: "Needs extra help", ms: "Perlu bantuan tambahan" } as const;
