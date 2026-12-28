import { vi } from "vitest";

vi.unmock("../../lib/ownEvidence");
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { maxEvidenceBytes } from "../../lib/evidenceFile";
import { evidenceOnItsWay } from "../../lib/ownEvidence";
import { description } from "../new-campaign/helpers";
import { click, messages } from "../own-campaign/helpers";
import { evidenceField, openDraft, resetEvidence, selectEvidence, textsOf, type Loc } from "./editor";
import { evidenceApi, file } from "./evidenceApi";

resetEvidence();
const { photoRetry } = messages.en.DraftEditor;

test("after no sure answer, Try again and the next page send the same file", async () => {
  const t = textsOf("en").evidence;
  const api = evidenceApi([503, 502, 429]);
  await openDraft();
  await selectEvidence(file());
  await screen.findByText(t.unknown);
  expect([evidenceField(), screen.queryByText(t.saved)]).toEqual([null, null]);
  click(photoRetry);
  await screen.findByText(t.unknown);
  cleanup();
  await openDraft();
  await screen.findByText(t.unknown);
  click(photoRetry);
  await screen.findByText(t.saved);
  expect(api.sent.map(({ name }) => name)).toEqual(Array(4).fill("estimate.pdf"));
  expect(evidenceOnItsWay.size).toBe(0);
});

test.each([413, 415, 422])("a file that the API refuses with %i is not saved, and the member selects another file", async (status) => {
  const t = textsOf("en");
  const api = evidenceApi([status]);
  await openDraft();
  await selectEvidence(file());
  await screen.findByText(t.errors.evidence.refused);
  expect(screen.queryByText(t.evidence.saved)).toBeNull();
  await selectEvidence(file("second.png", "image/png"));
  await screen.findByText(t.evidence.saved);
  expect(api.sent.map(({ name }) => name)).toEqual(["estimate.pdf", "second.png"]);
});

test("when the campaign has another file, the page says that this file is not saved", async () => {
  const t = textsOf("en").evidence;
  evidenceApi([409]);
  await openDraft();
  await selectEvidence(file());
  await screen.findByText(t.conflict);
  expect([evidenceField(), screen.queryByText(t.saved), evidenceOnItsWay.size]).toEqual([null, null, 0]);
});

const wrong = [
  ["type", file("cat.gif", "image/gif")],
  ["size", file("big.pdf", "application/pdf", maxEvidenceBytes + 1)],
  ["empty", file("empty.pdf", "application/pdf", 0)],
] as const;
test.each(["en", "ms"].flatMap((locale) => wrong.map(([error, bad]) => [locale as Loc, error, bad] as const)))(
  "in %s, the error %s shows at the field, and nothing goes to the API",
  async (locale, error, bad) => {
    const t = textsOf(locale);
    const api = evidenceApi();
    await openDraft(locale);
    await selectEvidence(bad, locale);
    expect(description(evidenceField(locale)!)).toContain(t.errors.evidence[error]);
    expect(api.sent).toEqual([]);
    await selectEvidence(file("ok.pdf", "application/pdf", maxEvidenceBytes), locale);
    await screen.findByText(t.evidence.saved);
  },
);
