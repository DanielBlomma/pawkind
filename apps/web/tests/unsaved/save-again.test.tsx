import "./mocks";

import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { slow } from "../auto-save/slow";
import { demoCampaigns } from "../helpers/demoStore";
import { heading, messages, photoUrl, stepText, type } from "../new-campaign/helpers";
import { fillStorage } from "./fullStore";
import { resetUnsavedTests } from "./mocks";
import { failFirstSave, openAddress, savedText, story } from "./page";

resetUnsavedTests();

for (const locale of ["en", "ms"] as const) {
  const { NewCampaign: t, DraftEditor: d } = messages[locale];

  test(`in ${locale}, the save works after the reload when the storage has space: one draft, and nothing unsaved`, async () => {
    const makeSpace = fillStorage();
    await failFirstSave(locale);
    openAddress(locale);
    await screen.findByText(savedText(locale).failed);
    expect(demoCampaigns()).toEqual([]);
    makeSpace();
    openAddress(locale);
    await screen.findByText(savedText(locale).saved);
    expect(screen.queryByText(savedText(locale).failed)).toBeNull();
    expect(demoCampaigns()).toMatchObject([{ animalName: "Bobby", photo: photoUrl, photoSha256: "hash", factsLocale: locale, parts: { story } }]);
    expect(location.pathname).toBe(`/${locale}/shelters/drafts/${demoCampaigns()[0].id}`);
    expect(Object.keys(sessionStorage)).toEqual([]);
    type(d.parts.story, "Bobby runs.");
    await screen.findByText(savedText(locale).saving);
    await screen.findByText(savedText(locale).saved, undefined, slow);
    expect(demoCampaigns()).toMatchObject([{ parts: { story: "Bobby runs." } }]);
    expect(heading()).toContain(stepText(t, 3));
  });
}
