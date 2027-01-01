import "./mocks";

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { demoCampaigns } from "../helpers/demoStore";
import { button, field, messages, type } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, openAddress, savedText, story } from "./page";

resetUnsavedTests();
const { NewCampaign: t, DraftEditor: d } = messages.en;

test("a key just before the reload stays, and a corrected fact changes only the template text", async () => {
  fillStorage();
  await failFirstSave("en");
  type(d.parts.story, "Bobby runs.");
  openAddress("en");
  expect(field(d.parts.story).value).toBe("Bobby runs.");
  fireEvent.click(button(t.back));
  type(t.careNeedLabel, "A new cast");
  fireEvent.click(button(t.continue));
  expect(field(d.parts.title).value).toContain("A new cast");
  expect(field(d.parts.story).value).toBe("Bobby runs.");
});

test("in the other page language, the text keeps its language, and a corrected fact changes only the template text", async () => {
  const makeSpace = fillStorage();
  await failFirstSave("en");
  const title = field(d.parts.title).value;
  makeSpace();
  openAddress("ms", location.pathname.replace("/en/", "/ms/"));
  await screen.findByText(savedText("ms").saved);
  expect(demoCampaigns()).toMatchObject([{ locale: "en", factsLocale: "en", parts: { title, story } }]);
  fireEvent.click(button(messages.ms.NewCampaign.back));
  type(messages.ms.NewCampaign.careNeedLabel, "A new cast");
  fireEvent.click(button(messages.ms.NewCampaign.continue));
  expect(field(messages.ms.DraftEditor.parts.title).value).toBe(title.replace("Surgery on a broken leg", "A new cast"));
  expect(field(messages.ms.DraftEditor.parts.story).value).toBe(story);
});
