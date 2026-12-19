import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), save: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create, saveOwnRevision: mocks.save }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { saveNewCampaign } from "../../lib/newCampaignStore";
import { bobby } from "../draft-editor/helpers";
import { approved, bobbyDraft, click, messages, renderOwn } from "./helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

// B-64 with B-22: an approved shelter sees the old intro, after Preview moved the draft of the tab to the API.
for (const locale of ["en", "ms"] as const) {
  test(`${locale}: the preview intro of an approved shelter`, async () => {
    const t = messages[locale].DraftEditor;
    mocks.create.mockResolvedValue({ campaign: bobbyDraft });
    mocks.save.mockResolvedValue({ campaign: bobbyDraft });
    const saved = saveNewCampaign(bobby, approved.draftsKey);
    renderOwn(<DraftEditorPage id={saved.id} />, locale);
    click(t.preview);
    expect(await screen.findByText(t.previewIntro)).toBeTruthy();
    expect(screen.queryByText(t.previewIntroWaiting)).toBeNull();
    expect(screen.queryByText(t.previewIntroOnly)).toBeNull();
  });
}
