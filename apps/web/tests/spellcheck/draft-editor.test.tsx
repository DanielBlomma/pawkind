import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup } from "@testing-library/react";
import { afterEach, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { openEditor } from "../draft-editor/helpers";
import { bobbyDraft, messages, renderOwn } from "../own-campaign/helpers";
import { ready } from "../own-campaign/ready";
import { expectSpellCheck } from "./check";

afterEach(() => (cleanup(), sessionStorage.clear()));
const parts = ["title", "story", "need"] as const;

test.each(["en", "ms"] as const)("in %s, the parts of a tab draft have the spell check in the page language", (locale) => {
  openEditor(locale);
  for (const part of parts) expectSpellCheck(messages[locale].DraftEditor.parts[part], locale);
});

test.each([
  ["ms", "en"],
  ["en", "ms"],
] as const)("an API draft in %s on the %s page has the spell check in the language of its text", async (text, page) => {
  renderOwn(<OwnDraft id={bobbyDraft.id} found={{ ...bobbyDraft, locale: text }} />, page);
  await ready(page);
  for (const part of parts) expectSpellCheck(messages[page].DraftEditor.parts[part], text);
});
