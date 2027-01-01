import "./mocks";

import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { demoKey } from "../../lib/demo/demoStore";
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
  const writes = vi.mocked(Storage.prototype.setItem).mock.calls;
  const before = writes.length;
  fireEvent.click(button(t.continue));
  await act(async () => lock.answer());
  await screen.findByText(savedText("en").failed);
  const kept = writes.slice(before).filter(([key]) => key === "pawkind-demo-unsaved");
  // Continue, the slow save from before Back, and the save after Continue.
  expect(kept.map(([, text]) => JSON.parse(text).campaign.careNeed)).toEqual(Array(3).fill("A new cast"));
});
