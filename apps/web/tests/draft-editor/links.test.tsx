import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { NewCampaignCards } from "../../components/NewCampaignCards";
import { newCampaignsKey, saveNewCampaign } from "../../lib/newCampaignStore";
import { renderIn } from "../new-campaign/helpers";
import { bobby, messages } from "./helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, a draft card links to its editor, and an unknown id shows not found", (locale) => {
  const t = messages[locale];
  const saved = saveNewCampaign(bobby, newCampaignsKey);
  renderIn(locale, <ul><NewCampaignCards /></ul>);
  const link = screen.getByRole("link", { name: t.DraftEditor.editLink });
  expect(link.getAttribute("href")).toBe(`/${locale}/shelters/drafts/${saved.id}`);
  cleanup();
  renderIn(locale, <DraftEditorPage id="no-such-draft" />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(t.DraftEditor.notFoundTitle);
});
