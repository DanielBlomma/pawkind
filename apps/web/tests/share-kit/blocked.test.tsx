import { vi } from "vitest";

const { fetchKit, postText, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, copyButton, copyNotes, openKit, setClipboard } from "./helpers";
import { only } from "./kits";

beforeEach(() => fetchKit.mockReset().mockResolvedValue(readyKit()));
afterEach(() => {
  cleanup();
  setClipboard(undefined);
});

test.each([
  ["the browser rejects the copy", { writeText: vi.fn().mockRejectedValue(new DOMException("Denied", "NotAllowedError")) }],
  ["the browser has no clipboard API", undefined],
])("when %s, the status says it and the text of the post is selected", async (_, clipboard) => {
  setClipboard(clipboard);
  await openKit("en");
  await click(copyButton("Copy the Facebook post")[1]);
  const blocked = "Your browser did not let us copy. The Facebook post in Bahasa Melayu is selected now.";
  expect(copyNotes()).toEqual(only(3, `${blocked} Copy it with the menu or the keyboard.`));
  expect(window.getSelection()?.toString()).toBe(postText("facebook", "ms"));
});
