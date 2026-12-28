import { vi } from "vitest";

vi.unmock("../../lib/ownEvidence");
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { evidenceOnItsWay } from "../../lib/evidenceOnItsWay";
import { evidenceField, openDraft, resetEvidence, selectEvidence, textsOf } from "./editor";
import { evidenceApi, file } from "./evidenceApi";

resetEvidence();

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
