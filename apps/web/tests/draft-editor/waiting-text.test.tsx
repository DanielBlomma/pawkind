import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DashboardProvider } from "../../components/DashboardContext";
import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { NewCampaignCards } from "../../components/NewCampaignCards";
import { demoDashboard, ownDashboard, type Dashboard, type Review } from "../../lib/dashboardScope";
import { saveNewCampaign } from "../../lib/newCampaignStore";
import { messages, renderIn } from "../new-campaign/helpers";
import { bobby } from "./helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

const own = (shelter_status: Review["shelter_status"]) => ownDashboard("h", { shelter_status, shelter_reason: null, shelter_place: null });
const cases: [string, Dashboard][] = [["waiting", own("waiting_for_review")], ["rejected", own("rejected")], ["approved", own("approved")], ["demo", demoDashboard]];

// B-123: a waiting shelter reads on the Draft card and in the editor that it can publish after the approval.
for (const locale of ["en", "ms"] as const) {
  for (const [who, dashboard] of cases) {
    test(`${locale}: the Draft card and the editor, ${who}`, () => {
      const t = messages[locale].DraftEditor;
      const count = who === "waiting" ? 1 : 0;
      const saved = saveNewCampaign(bobby, dashboard.draftsKey);
      renderIn(locale, <DashboardProvider value={dashboard}><ul><NewCampaignCards /></ul></DashboardProvider>);
      expect(screen.getByRole("link", { name: t.editLink }).className).toBe("pk-button pk-button--secondary");
      expect(screen.queryAllByText(t.publishAfterApproval)).toHaveLength(count);
      cleanup();
      renderIn(locale, <DashboardProvider value={dashboard}><DraftEditorPage id={saved.id} /></DashboardProvider>);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(t.editTitle);
      expect(screen.queryAllByText(t.publishAfterApproval)).toHaveLength(count);
    });
  }
}
