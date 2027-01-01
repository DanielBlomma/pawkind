import "./mocks";

import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { demoKey } from "../../lib/demo/demoStore";
import { demoCampaigns } from "../helpers/demoStore";
import { button, messages, type } from "../new-campaign/helpers";
import { later } from "../shelter-page/later";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, savedText } from "./page";

resetUnsavedTests();
const { NewCampaign: t, DraftEditor: d } = messages.en;

test("a slow save from before Back does not save the older facts when the storage has space again", async () => {
  const makeSpace = fillStorage();
  await failFirstSave("en");
  const lock = later(undefined);
  void navigator.locks.request(demoKey, () => lock.promise);
  type(d.parts.story, "Bobby runs.");
  fireEvent.click(button(t.back));
  type(t.careNeedLabel, "A new cast");
  fireEvent.click(button(t.continue));
  makeSpace();
  const writes = vi.spyOn(Storage.prototype, "setItem").mock.calls;
  await act(async () => lock.answer());
  await screen.findByText(savedText("en").saved);
  const saves = writes.filter(([key]) => key === demoKey).map(([, text]) => JSON.parse(text).campaigns[0].careNeed);
  expect(saves).toEqual(["A new cast"]);
  expect(demoCampaigns()).toMatchObject([{ careNeed: "A new cast", parts: { story: "Bobby runs." } }]);
  expect(Object.keys(sessionStorage)).toEqual([]);
});
