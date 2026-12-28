import { vi } from "vitest";

vi.unmock("../../lib/ownEvidence");
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { evidenceOnItsWay } from "../../lib/evidenceOnItsWay";
import { evidenceField, openDraft, resetEvidence, selectEvidence, textsOf } from "./editor";
import { evidenceApi, file } from "./evidenceApi";

resetEvidence();

test("after no sure answer, the member can select another file", async () => {
  const t = textsOf("en").evidence;
  const api = evidenceApi([502]);
  await openDraft();
  await selectEvidence(file());
  await screen.findByText(t.unknown);
  expect(evidenceField()?.disabled).toBe(false);
  await selectEvidence(file("second.png", "image/png"));
  await screen.findByText(t.saved);
  expect(api.sent.map(({ name }) => name)).toEqual(["estimate.pdf", "second.png"]);
});

test("a page that opens again during the upload waits for that upload, and sends nothing", async () => {
  const t = textsOf("en").evidence;
  const api = evidenceApi(["hold", 429]);
  await openDraft();
  await selectEvidence(file());
  cleanup();
  await openDraft();
  await screen.findByText(t.saving);
  api.release();
  await screen.findByText(t.saved);
  expect([api.sent.length, evidenceOnItsWay.size]).toEqual([1, 0]);
});
