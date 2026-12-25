import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));

import { act, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { saveDemoCampaign } from "../../lib/demo/demoCampaigns";
import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { demoCampaigns, seedDemoCampaign } from "../helpers/demoStore";
import { button, renderIn } from "../new-campaign/helpers";
import { bobby, messages } from "./helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const newest = { title: "Help Bobby today", story: "Bobby is a dog.", need: "Surgery" };

for (const [text, parts] of [["the template", undefined], ["a saved text", { ...newest, title: "Help Bobby" }]] as const) {
  test(`a Save with no change in a tab that opened with ${text} keeps the newer text of another tab`, async () => {
    mocks.push.mockClear();
    const saved = seedDemoCampaign(bobby, { parts, locale: parts && "en" });
    renderIn("ms", <DraftEditorPage id={saved.id} />);
    await act(() => saveDemoCampaign(saved, newest, "en"));
    fireEvent.click(button(messages.ms.NewCampaign.save));
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    expect(demoCampaigns()).toMatchObject([{ parts: newest, locale: "en" }]);
  });
}
