import "./mocks";

import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { demoKey } from "../../lib/demo/demoStore";
import { readUnsaved } from "../../lib/demo/unsavedDemo";
import { button, messages, type } from "../new-campaign/helpers";
import { later } from "../shelter-page/later";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, savedText } from "./page";

resetUnsavedTests();
const { NewCampaign: t, DraftEditor: d } = messages.en;

test("a slow failed save from before Back does not replace the corrected facts of the tab", async () => {
  fillStorage();
  await failFirstSave("en");
  const lock = later(undefined);
  void navigator.locks.request(demoKey, () => lock.promise);
  type(d.parts.story, "Bobby runs.");
  fireEvent.click(button(t.back));
  await act(async () => {});
  type(t.careNeedLabel, "A new cast");
  fireEvent.click(button(t.continue));
  const careNeeds: (string | undefined)[] = [];
  const watch = setInterval(() => careNeeds.push(readUnsaved()?.campaign.careNeed), 0);
  await act(async () => lock.answer());
  await screen.findByText(savedText("en").failed);
  clearInterval(watch);
  expect(new Set(careNeeds)).toEqual(new Set(["A new cast"]));
});
