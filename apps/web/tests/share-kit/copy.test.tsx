import { vi } from "vitest";

const { fetchKit, postText, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, copyButton, copyNotes, openKit, setClipboard } from "./helpers";
import { only } from "./kits";

beforeEach(() => fetchKit.mockReset().mockResolvedValue(readyKit()));
afterEach(() => {
  cleanup();
  setClipboard(undefined);
});

test.each([
  ["en", "Copy the Instagram post", "Instagram post in Bahasa Melayu copied."],
  ["ms", "Salin hantaran Instagram", "Hantaran Instagram dalam Bahasa Melayu disalin."],
] as const)("in %s, one push copies the full post with its link, and the live region says it", async (locale, name, said) => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  setClipboard({ writeText });
  await openKit(locale);
  expect(screen.getAllByRole("status").filter((note) => note.matches(".share-kit-note"))).toHaveLength(6);
  expect(copyNotes()).toEqual(only(0, ""));
  await click(copyButton(name)[1]);
  expect(writeText).toHaveBeenCalledWith(postText("instagram", "ms"));
  expect(copyNotes()).toEqual(only(4, said));
});

test("a second copy gives the text of the second post", async () => {
  setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
  await openKit("en");
  await click(copyButton("Copy the Facebook post")[0]);
  await click(copyButton("Copy the TikTok post")[0]);
  expect(copyNotes()).toEqual(only(2, "TikTok post in English copied."));
});
