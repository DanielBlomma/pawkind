import "./mocks";

import { fireEvent } from "@testing-library/react";
import { expect, test } from "vitest";

import { button, field, messages, type } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, openAddress } from "./page";

resetUnsavedTests();
const { NewCampaign: t, DraftEditor: d } = messages.en;

function correctCareNeed(value: string) {
  fireEvent.click(button(t.back));
  type(t.careNeedLabel, value);
  fireEvent.click(button(t.continue));
}

test("a corrected fact and a key just before a reload do not make the title an edit", async () => {
  fillStorage();
  await failFirstSave("en");
  correctCareNeed("A new cast");
  type(d.parts.story, "Bobby runs.");
  openAddress("en");
  expect(field(d.parts.story).value).toBe("Bobby runs.");
  correctCareNeed("A new collar");
  expect(field(d.parts.title).value).toContain("A new collar");
});
