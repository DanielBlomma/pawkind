import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));

import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DashboardProvider } from "../../components/DashboardContext";
import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { demoDashboard, ownDashboard, type Dashboard, type Review } from "../../lib/dashboardScope";
import { saveDraftFor } from "../helpers/demoStore";
import { messages, renderIn } from "../new-campaign/helpers";
import { bobby } from "./helpers";

beforeEach(() => (sessionStorage.clear(), localStorage.clear()));
afterEach(cleanup);

const keys = ["previewIntroSend", "previewIntroDemo", "previewIntroWaiting", "previewIntroOnly"] as const;
const own = (shelter_status: Review["shelter_status"]) => ownDashboard("h", { shelter_status, shelter_reason: null, shelter_place: null });
const cases: [string, Dashboard, (typeof keys)[number]][] = [
  ["a waiting shelter", own("waiting_for_review"), "previewIntroWaiting"],
  ["a rejected shelter", own("rejected"), "previewIntroOnly"],
  ["the demo shelter", demoDashboard, "previewIntroDemo"],
];

// B-64: the preview intro agrees with what the shelter can do (#2662). Approved: own-campaign/intro.
for (const locale of ["en", "ms"] as const) {
  for (const [who, dashboard, key] of cases) {
    test(`${locale}: the preview intro of ${who}`, () => {
      const t = messages[locale].DraftEditor;
      const saved = saveDraftFor(dashboard, bobby);
      renderIn(locale, <DashboardProvider value={dashboard}><DraftEditorPage id={saved.id} /></DashboardProvider>);
      fireEvent.click(screen.getByRole("button", { name: t.preview }));
      expect(screen.getByText(t[key])).toBeTruthy();
      for (const other of keys.filter((k) => k !== key)) expect(screen.queryByText(t[other])).toBeNull();
    });
  }
}
