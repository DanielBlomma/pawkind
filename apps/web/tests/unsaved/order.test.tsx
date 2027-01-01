import "./mocks";

import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { keepCopy } from "../../lib/draftCopy";
import { readUnsaved } from "../../lib/demo/unsavedDemo";
import { slow } from "../auto-save/slow";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "../new-campaign/flow";
import { field, messages, type } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, openAddress, openNew, savedText, story } from "./page";

resetUnsavedTests();
const { NewCampaign: t, DraftEditor: d } = messages.en;

test("a later save error of a saved campaign does not replace the unsaved campaign of the tab", async () => {
  const makeSpace = fillStorage();
  await failFirstSave("en");
  const first = readUnsaved()?.campaign.id;
  makeSpace();
  openNew("en");
  await fillToReview(t);
  await screen.findByText(savedText("en").saved);
  fillStorage();
  type(d.parts.story, "Luna sleeps.");
  await screen.findByText(savedText("en").failed, undefined, slow);
  expect(demoCampaigns()).toHaveLength(1);
  expect(readUnsaved()?.campaign.id).toBe(first);
  openAddress("en");
  expect(field(d.parts.story).value).toBe("Luna sleeps.");
});

test("a text copy that is older than the unsaved campaign does not come back", async () => {
  fillStorage();
  await failFirstSave("en");
  const { campaign, edits } = readUnsaved()!;
  keepCopy(campaign.id, { parts: { title: "", story: "Old", need: "" }, edits: { story: "Old", count: (edits.count ?? 0) - 1 }, locale: "en" });
  openAddress("en");
  expect(field(d.parts.story).value).toBe(story);
});
