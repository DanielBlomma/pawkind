import { DashboardProvider } from "../../components/DashboardContext";
import { UpdateForm } from "../../components/campaignUpdate/UpdateForm";
import { ownDashboard } from "../../lib/dashboardScope";
import { renderIn } from "../new-campaign/helpers";

/** The update form of an approved own shelter (B-32): it publishes in the API. */
export function renderOwn(locale: "en" | "ms") {
  const own = ownDashboard("selangor-stray-care", { shelter_status: "approved", shelter_reason: null, shelter_place: null });
  const form = <UpdateForm campaignId="bella-leg-surgery" campaignName="Bella" />;
  renderIn(locale, <DashboardProvider value={own}>{form}</DashboardProvider>);
}
