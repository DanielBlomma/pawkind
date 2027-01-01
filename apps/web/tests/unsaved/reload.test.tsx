import "./mocks";

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { button, field, heading, messages, photoUrl, stepText } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, openAddress, savedText, story } from "./page";

resetUnsavedTests();

for (const locale of ["en", "ms"] as const) {
  const { NewCampaign: t, DraftEditor: d } = messages[locale];

  test(`in ${locale}, a reload after a failed first save shows step 3 with the photo, the facts, the story and the error`, async () => {
    fillStorage();
    await failFirstSave(locale);
    openAddress(locale);
    expect(heading()).toContain(stepText(t, 3));
    expect(field(d.parts.story).value).toBe(story);
    expect([...document.querySelectorAll("img")].map((image) => image.getAttribute("src"))).toContain(photoUrl);
    await screen.findByText(savedText(locale).failed);
    fireEvent.click(button(t.back));
    expect(field(t.animalNameLabel).value).toBe("Bobby");
    expect(field(t.species.dog).checked).toBe(true);
    expect(field(t.careNeedLabel).value).toBe("Surgery on a broken leg");
    expect(field(t.targetLabel).value).toBe("1500");
  });
}
