import { vi } from "vitest";

vi.unmock("../../lib/ownEvidence");
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { click, messages } from "../own-campaign/helpers";
import { description } from "../new-campaign/helpers";
import { evidenceField, openDraft, resetEvidence, selectEvidence, textsOf } from "./editor";
import { evidenceApi, file } from "./evidenceApi";

resetEvidence();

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
