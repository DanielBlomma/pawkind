import "./mocks";

import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { readUnsaved } from "../../lib/demo/unsavedDemo";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "../new-campaign/flow";
import { messages, type } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { openAddress, openNew, savedText } from "./page";

resetUnsavedTests();
const t = messages.en.NewCampaign;

test("a first edit in the other page language, just before a reload, keeps the language of that page", async () => {
  const makeSpace = fillStorage();
  openNew("en");
  await fillToReview(t);
  await screen.findByText(savedText("en").failed);
  openAddress("ms", location.pathname.replace("/en/", "/ms/"));
  type(messages.ms.DraftEditor.parts.story, "Bobby suka berjalan.");
  expect(readUnsaved()?.locale).toBe("en");
  openAddress("ms");
  const opened = (await screen.findByLabelText(messages.ms.DraftEditor.parts.story)) as HTMLTextAreaElement;
  expect(opened.value).toBe("Bobby suka berjalan.");
  for (const text of screen.getAllByText("Bobby suka berjalan.")) expect(text.closest("[lang]")?.getAttribute("lang")).not.toBe("en");
  await screen.findByText(savedText("ms").failed);
  makeSpace();
  openAddress("ms");
  await screen.findByText(savedText("ms").saved);
  expect(demoCampaigns()).toMatchObject([{ locale: "ms", factsLocale: "en", parts: { story: "Bobby suka berjalan." } }]);
});
