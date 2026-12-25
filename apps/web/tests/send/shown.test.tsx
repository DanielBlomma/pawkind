import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { DashboardProvider } from "../../components/DashboardContext";
import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { ownDashboard } from "../../lib/dashboardScope";
import { renderIn } from "../new-campaign/helpers";
import { approved, bobbyDraft, messages } from "../own-campaign/helpers";
import { ready } from "../own-campaign/ready";

const t = messages.en;
afterEach(cleanup);

test("a campaign with a photo shows no photo field, and a shelter with a place no place select", async () => {
  const photo = `/api/shelters/${approved.shelterId}/campaigns/${bobbyDraft.id}/photos/p0`;
  const placed = ownDashboard(approved.shelterId, { ...approved.review!, shelter_place: "perak" });
  renderIn("en", (
    <DashboardProvider value={placed}>
      <OwnDraft id={bobbyDraft.id} found={bobbyDraft} photo={photo} />
    </DashboardProvider>
  ));
  await ready();
  expect(within(screen.getByRole("article")).getByRole("img").getAttribute("src")).toBe(photo);
  expect(screen.queryByLabelText(t.NewCampaign.photoLabel)).toBeNull();
  expect(screen.queryByLabelText(t.DraftEditor.placeLabel)).toBeNull();
});
