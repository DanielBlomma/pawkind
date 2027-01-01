import "./mocks";

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "../new-campaign/flow";
import { button, field, messages, type } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, openAddress, openNew, savedText, story } from "./page";

resetUnsavedTests();
const { NewCampaign: t, DraftEditor: d } = messages.en;

function correctCareNeed(value: string) {
  fireEvent.click(button(t.back));
  type(t.careNeedLabel, value);
  fireEvent.click(button(t.continue));
}

test("a first edit in the other page language, just before a reload, keeps the language of that page", async () => {
  const makeSpace = fillStorage();
  openNew("en");
  await fillToReview(t);
  await screen.findByText(savedText("en").failed);
  openAddress("ms", location.pathname.replace("/en/", "/ms/"));
  await screen.findByText(savedText("ms").failed);
  type(messages.ms.DraftEditor.parts.story, "Bobby suka berjalan.");
  makeSpace();
  openAddress("ms");
  await screen.findByText(savedText("ms").saved);
  expect(demoCampaigns()).toMatchObject([{ locale: "ms", factsLocale: "en", parts: { story: "Bobby suka berjalan." } }]);
});

test("a corrected fact and a key just before a reload do not make the title an edit", async () => {
  fillStorage();
  await failFirstSave("en");
  correctCareNeed("A new cast");
  type(d.parts.story, "Bobby runs.");
  openAddress("en");
  expect(field(d.parts.story).value).toBe("Bobby runs.");
  correctCareNeed("A new collar");
  expect(field(d.parts.title).value).toContain("A new collar");
  expect(field(d.parts.story).value).not.toBe(story);
});
