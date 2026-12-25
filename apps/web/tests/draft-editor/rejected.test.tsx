import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { NewCampaignCards } from "../../components/NewCampaignCards";
import { decideDemo } from "../../lib/demo/demoActions";
import { addDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { renderIn } from "../new-campaign/helpers";
import { area, bobby, messages } from "./helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const parts = { title: "A new leg for Bobby", story: "Bobby likes walks.", need: "The vet bill." };
const reason = "The photo does not show the leg.";

test.each(["en", "ms"] as const)("in %s, a rejected campaign shows the reason, and its editor opens with the sent text", (locale) => {
  const t = messages[locale];
  const saved = addDemoCampaign(bobby);
  sendDemoCampaign(saved.id, parts);
  decideDemo("campaigns", saved.id, { status: "rejected", reason });
  renderIn(locale, <ul><NewCampaignCards /></ul>);
  const card = screen.getByRole("listitem");
  expect(within(card).getByText(t.Shelter.status.rejected)).toBeTruthy();
  expect(within(card).getByText(t.Shelter.rejectedReason.replace("{reason}", reason))).toBeTruthy();
  expect(within(card).getByRole("link", { name: t.DraftEditor.editLink })).toBeTruthy();
  cleanup();
  renderIn(locale, <DraftEditorPage id={saved.id} />);
  expect(screen.getByText(t.Shelter.rejectedReason.replace("{reason}", reason))).toBeTruthy();
  expect(area(t.DraftEditor.parts.title).value).toBe(parts.title);
  expect(area(t.DraftEditor.parts.story).value).toBe(parts.story);
});
