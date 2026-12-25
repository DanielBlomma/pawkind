import { act, cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { NewCampaignCards } from "../../components/NewCampaignCards";
import { decideDemo } from "../../lib/demo/demoActions";
import { saveDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { renderIn } from "../new-campaign/helpers";
import { bobby, messages } from "./helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const parts = { title: "A new leg for Bobby", story: "Bobby likes walks.", need: "The vet bill." };

test.each(["en", "ms"] as const)("in %s, a sent campaign shows Waiting for review, then Published, and a preview only", async (locale) => {
  const t = messages[locale];
  const saved = await saveDemoCampaign(bobby, undefined, "en");
  await sendDemoCampaign(saved, parts, "ms");
  renderIn(locale, <ul><NewCampaignCards /></ul>);
  const card = screen.getByRole("listitem");
  expect(within(card).getByRole("heading").textContent).toBe(parts.title);
  expect(within(card).getByRole("heading").getAttribute("lang")).toBe(locale === "en" ? "ms" : null);
  expect(within(card).getByText(t.Shelter.status.waiting)).toBeTruthy();
  await act(() => decideDemo("campaigns", saved.id, { status: "published" }));
  expect(within(card).getByText(t.Shelter.status.published)).toBeTruthy();
  expect(within(card).getByRole("link", { name: t.DraftEditor.previewLink }).getAttribute("href")).toBe(`/${locale}/shelters/drafts/${saved.id}`);
  cleanup();
  renderIn(locale, <DraftEditorPage id={saved.id} />);
  expect(screen.getByRole("status").textContent).toContain(t.Shelter.status.published);
  expect(screen.getByRole("article").textContent).toContain(parts.story);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});
