import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { NewCampaignCards } from "../../components/NewCampaignCards";
import { newCampaignsKey, saveNewCampaign } from "../../lib/newCampaignStore";
import { publishNewCampaign } from "../../lib/publishCampaign";
import { renderIn } from "../new-campaign/helpers";
import { bobby, messages } from "./helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);
const parts = { title: "A new leg for Bobby", story: "Bobby likes walks.", need: "The vet bill." };

test.each(["en", "ms"] as const)("in %s, a published campaign shows Published and a preview only", (locale) => {
  const t = messages[locale];
  const saved = saveNewCampaign(bobby, newCampaignsKey);
  publishNewCampaign(saved.id, parts, newCampaignsKey);
  renderIn(locale, <ul><NewCampaignCards /></ul>);
  const card = screen.getByRole("listitem");
  expect(within(card).getByRole("heading").textContent).toBe(parts.title);
  expect(within(card).getByText(t.Shelter.status.published)).toBeTruthy();
  expect(within(card).getByRole("link", { name: t.DraftEditor.previewLink }).getAttribute("href")).toBe(`/${locale}/shelters/drafts/${saved.id}`);
  cleanup();
  renderIn(locale, <DraftEditorPage id={saved.id} />);
  expect(screen.getByRole("status").textContent).toContain(t.DraftEditor.publishedTitle);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});
