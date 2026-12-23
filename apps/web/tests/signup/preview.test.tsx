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

const waiting = ownDashboard("happy-tails-3f9a1c", { shelter_status: "waiting_for_review", shelter_reason: null, shelter_place: null });

test("the preview of a waiting shelter has no Approve and publish, and says why", () => {
  const t = messages.en.DraftEditor;
  const saved = saveNewCampaign(bobby, waiting.draftsKey);
  renderIn("en", <DashboardProvider value={waiting}><DraftEditorPage id={saved.id} /></DashboardProvider>);
  fireEvent.click(screen.getByRole("button", { name: t.preview }));
  expect(screen.queryByRole("button", { name: t.approve })).toBeNull();
  expect(screen.getByRole("status").textContent).toContain(messages.en.Shelter.waiting);
  expect(screen.getByRole("button", { name: t.backToEdit })).toBeTruthy();
});
