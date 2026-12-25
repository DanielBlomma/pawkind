import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DashboardProvider } from "../../components/DashboardContext";
import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { demoDashboard, ownDashboard } from "../../lib/dashboardScope";
import { saveDraftFor } from "../helpers/demoStore";
import { bobby } from "../draft-editor/helpers";
import { messages, renderIn } from "../new-campaign/helpers";

beforeEach(() => (sessionStorage.clear(), localStorage.clear()));
afterEach(cleanup);
const own = (status: "approved" | "waiting_for_review") =>
  ownDashboard("h", { shelter_status: status, shelter_reason: null, shelter_place: null });

for (const locale of ["en", "ms"] as const) {
  test(`${locale}: an approved and a waiting shelter read that the moderator approves; the demo editor keeps its text`, () => {
    const t = messages[locale].DraftEditor;
    for (const [dashboard, shown, hidden] of [[own("approved"), t.editIntroOwn, t.editIntro], [own("waiting_for_review"), t.editIntroOwn, t.editIntro], [demoDashboard, t.editIntro, t.editIntroOwn]] as const) {
      const saved = saveDraftFor(dashboard, bobby);
      renderIn(locale, <DashboardProvider value={dashboard}><DraftEditorPage id={saved.id} /></DashboardProvider>);
      expect([screen.queryAllByText(shown).length, screen.queryAllByText(hidden).length]).toEqual([1, 0]);
      cleanup();
    }
  });

}
