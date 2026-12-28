import { vi } from "vitest";

vi.unmock("../../lib/ownEvidence");
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { evidenceOnItsWay } from "../../lib/evidenceOnItsWay";
import { bobbyDraft, messages } from "../own-campaign/helpers";
import { evidenceField, openDraft, resetEvidence, textsOf } from "./editor";
import { evidenceApi, file } from "./evidenceApi";

resetEvidence();
const send = () => screen.getByRole("button", { name: messages.en.DraftEditor.send }) as HTMLButtonElement;

test("the file of the form goes to the API when the page opens, and the page says saved only after the answer", async () => {
  const t = textsOf("en").evidence;
  const [pdf, api] = [file(), evidenceApi(["hold"])];
  evidenceOnItsWay.set(bobbyDraft.id, { file: pdf });
  await openDraft();
  expect(await screen.findByText(t.saving)).toBeTruthy();
  expect([screen.queryByText(t.saved), send().disabled, api.sent.length]).toEqual([null, true, 1]);
  api.release();
  expect(await screen.findByText(t.saved)).toBeTruthy();
  expect([evidenceField(), send().disabled, api.sent[0].name]).toEqual([null, false, "estimate.pdf"]);

  // Back of the browser opens the page again: it asks the API, and sends nothing.
  cleanup();
  await openDraft();
  expect(await screen.findByText(t.saved)).toBeTruthy();
  expect(api.sent).toHaveLength(1);
  // The storage lost the file: the page believes the API.
  cleanup();
  api.saved = false;
  await openDraft();
  await screen.findByLabelText(messages.en.NewCampaign.evidenceLabel);
  expect(screen.queryByText(t.saved)).toBeNull();
});
