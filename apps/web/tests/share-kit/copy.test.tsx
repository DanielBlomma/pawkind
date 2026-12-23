import { vi } from "vitest";

const { fetchKit, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, copyButton, copyStatus, openKit, setClipboard } from "./helpers";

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
  expect(copyStatus().getAttribute("role")).toBe("status");
  expect(copyStatus().textContent).toBe("");
  await click(copyButton(name)[1]);
  const link = "http://web.test/ms/campaigns/milo-vaccines?src=instagram";
  expect(writeText).toHaveBeenCalledWith(`Help Milo (instagram, ms).\nTarget: RM 300\n${link}`);
  expect(copyStatus().textContent).toBe(said);
});

test("a second copy gives the text of the second post", async () => {
  setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
  await openKit("en");
  await click(copyButton("Copy the Facebook post")[0]);
  await click(copyButton("Copy the TikTok post")[0]);
  expect(copyStatus().textContent).toBe("TikTok post in English copied.");
});
