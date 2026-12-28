import { vi } from "vitest";

vi.unmock("../../lib/ownEvidence");
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { maxEvidenceBytes } from "../../lib/evidenceFile";
import { description } from "../new-campaign/helpers";
import { evidenceField, openDraft, resetEvidence, selectEvidence, textsOf, type Loc } from "./editor";
import { evidenceApi, file } from "./evidenceApi";

resetEvidence();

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
