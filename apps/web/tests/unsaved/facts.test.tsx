import "./mocks";

import { fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { photoDataUrl } from "../../lib/photoDataUrl";
import { button, field, messages, photo, selectFile, type } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, openAddress, story } from "./page";

resetUnsavedTests();
const { NewCampaign: t, DraftEditor: d } = messages.en;
const newPhoto = "data:image/jpeg;base64,BBBB";
const images = () => [...document.querySelectorAll("img")].map((image) => image.getAttribute("src"));

test("a corrected fact and a new photo stay after a reload just after Continue", async () => {
  fillStorage();
  await failFirstSave("en");
  fireEvent.click(button(t.back));
  fireEvent.click(button(t.back));
  vi.mocked(photoDataUrl).mockResolvedValueOnce(newPhoto);
  await selectFile(t.photoLabel, photo);
  fireEvent.click(button(t.continue));
  fireEvent.click(field(t.species.dog));
  type(t.careNeedLabel, "A new cast");
  fireEvent.click(button(t.continue));
  openAddress("en");
  expect(field(d.parts.title).value).toContain("A new cast");
  expect(field(d.parts.story).value).toBe(story);
  expect(images()).toContain(newPhoto);
});
