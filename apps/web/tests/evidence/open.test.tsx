import { vi } from "vitest";

vi.unmock("../../lib/ownEvidence");
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { evidenceOnItsWay } from "../../lib/ownEvidence";
import { bobbyDraft, click, messages } from "../own-campaign/helpers";
import { description } from "../new-campaign/helpers";
import { evidenceField, openDraft, resetEvidence, selectEvidence, textsOf } from "./editor";
import { evidenceApi, file } from "./evidenceApi";

resetEvidence();
const send = () => screen.getByRole("button", { name: messages.en.DraftEditor.send }) as HTMLButtonElement;

test("the file of the form goes to the API when the page opens, and the page says saved only after the answer", async () => {
  const t = textsOf("en").evidence;
  const [pdf, api] = [file(), evidenceApi(["hold"])];
  evidenceOnItsWay.set(bobbyDraft.id, pdf);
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

test.each(["en", "ms"] as const)("in %s, a draft with no file shows the field, and a selected file is saved", async (locale) => {
  const { evidence: t, evidenceHintOwn } = textsOf(locale);
  const api = evidenceApi();
  await openDraft(locale);
  await screen.findByLabelText(messages[locale].NewCampaign.evidenceLabel);
  expect(description(evidenceField(locale)!)).toBe(`${t.missing} ${evidenceHintOwn}`);
  expect(screen.queryByText(t.saved)).toBeNull();
  await selectEvidence(file("scan.webp", "image/webp"), locale);
  expect(await screen.findByText(t.saved)).toBeTruthy();
  expect(screen.getByText(t.private)).toBeTruthy();
  expect(api.sent.map(({ name }) => name)).toEqual(["scan.webp"]);
});

test("when the API does not tell if it has the file, the page says so, and Try again asks again", async () => {
  const t = textsOf("en").evidence;
  const api = evidenceApi([], true);
  api.down = true;
  await openDraft();
  await screen.findByText(t.unclear);
  expect([evidenceField(), screen.queryByText(t.saved)]).toEqual([null, null]);
  api.down = false;
  click(messages.en.DraftEditor.photoRetry);
  expect(await screen.findByText(t.saved)).toBeTruthy();
});
