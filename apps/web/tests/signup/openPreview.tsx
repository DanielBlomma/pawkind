import { fireEvent, screen } from "@testing-library/react";

import { DashboardProvider } from "../../components/DashboardContext";
import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { ownDashboard, type Review } from "../../lib/dashboardScope";
import { saveNewCampaign } from "../../lib/newCampaignStore";
import { bobby } from "../draft-editor/helpers";
import { messages, renderIn } from "../new-campaign/helpers";

export { messages };

/** Opens the campaign preview of a draft of an own shelter with the review status. */
export function openPreview(locale: "en" | "ms", review: Review) {
  const dashboard = ownDashboard("happy-tails-3f9a1c", review);
  const saved = saveNewCampaign(bobby, dashboard.draftsKey);
  renderIn(locale, <DashboardProvider value={dashboard}><DraftEditorPage id={saved.id} /></DashboardProvider>);
  fireEvent.click(screen.getByRole("button", { name: messages[locale].DraftEditor.preview }));
}
