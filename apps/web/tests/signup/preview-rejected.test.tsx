import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));

import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DashboardProvider } from "../../components/DashboardContext";
import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { ownDashboard } from "../../lib/dashboardScope";
import { saveNewCampaign } from "../../lib/newCampaignStore";
import { bobby } from "../draft-editor/helpers";
import { messages, renderIn } from "../new-campaign/helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

const rejected = ownDashboard("happy-tails-3f9a1c", { shelter_status: "rejected", shelter_reason: "No number.", shelter_place: null });

/** B-65 (#2662): a rejected shelter sees its rejected status in the campaign preview, not the waiting text. */
test.each(["en", "ms"] as const)("in %s, the preview of a rejected shelter shows the rejected status", (locale) => {
  const { DraftEditor: t, Shelter: s } = messages[locale];
  const saved = saveNewCampaign(bobby, rejected.draftsKey);
  renderIn(locale, <DashboardProvider value={rejected}><DraftEditorPage id={saved.id} /></DashboardProvider>);
  fireEvent.click(screen.getByRole("button", { name: t.preview }));
  expect(screen.queryByRole("button", { name: t.approve })).toBeNull();
  const alert = screen.getByRole("alert").textContent;
  expect(alert).toContain(s.rejected);
  expect(alert).toContain(s.rejectedText);
  expect(alert).toContain("No number.");
  expect(document.body.textContent).not.toContain(s.waiting);
});
