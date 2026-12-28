import { vi } from "vitest";

vi.unmock("../../lib/ownEvidence");
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { evidenceOnItsWay } from "../../lib/evidenceOnItsWay";
import { click, messages } from "../own-campaign/helpers";
import { evidenceField, openDraft, resetEvidence, selectEvidence, textsOf } from "./editor";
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
