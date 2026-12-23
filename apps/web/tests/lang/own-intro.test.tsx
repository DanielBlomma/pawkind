import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DashboardProvider } from "../../components/DashboardContext";
import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { demoDashboard, ownDashboard } from "../../lib/dashboardScope";
import { saveNewCampaign } from "../../lib/newCampaignStore";
import { bobby } from "../draft-editor/helpers";
import { messages, renderIn } from "../new-campaign/helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);
const own = ownDashboard("h", { shelter_status: "approved", shelter_reason: null, shelter_place: null });

for (const locale of ["en", "ms"] as const) {
  test(`${locale}: the own editor says that the moderator approves; the demo editor keeps its text`, () => {
    const t = messages[locale].DraftEditor;
    for (const [dashboard, shown, hidden] of [[own, t.editIntroOwn, t.editIntro], [demoDashboard, t.editIntro, t.editIntroOwn]] as const) {
      const saved = saveNewCampaign(bobby, dashboard.draftsKey);
      renderIn(locale, <DashboardProvider value={dashboard}><DraftEditorPage id={saved.id} /></DashboardProvider>);
      expect([screen.queryAllByText(shown).length, screen.queryAllByText(hidden).length]).toEqual([1, 0]);
      cleanup();
    }
  });

}
