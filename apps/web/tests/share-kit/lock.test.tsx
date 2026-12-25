import { vi } from "vitest";

const { fetchKit, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, copyButton, copyNotes, openKit, setClipboard } from "./helpers";
import { only } from "./kits";

beforeEach(() => fetchKit.mockReset().mockResolvedValue(readyKit()));
afterEach(() => {
  cleanup();
  setClipboard(undefined);
});

test.each([
  ["success", "Facebook post in English copied."],
  ["failure", "Your browser did not let us copy. The Facebook post in English is selected now. Copy it with the menu or the keyboard."],
])("while a copy runs, Copy is unavailable, so a late %s cannot replace a newer copy", async (result, said) => {
  let answer: (ok: boolean) => void = () => {};
  const held = new Promise<void>((done, fail) => (answer = (ok) => (ok ? done() : fail(new DOMException("x", "NotAllowedError")))));
  const writeText = vi.fn().mockReturnValueOnce(held).mockResolvedValue(undefined);
  setClipboard({ writeText });
  await openKit("en");
  await click(copyButton("Copy the Facebook post")[0]);
  const buttons = screen.getAllByRole("button", { name: /^Copy/ });
  expect(buttons.map((button) => button.getAttribute("aria-disabled"))).toEqual(Array(6).fill("true"));
  await click(copyButton("Copy the Instagram post")[0]);
  expect(writeText).toHaveBeenCalledTimes(1);
  await act(async () => answer(result === "success"));
  expect(copyNotes()).toEqual(only(0, said));
  expect(buttons.map((button) => button.getAttribute("aria-disabled"))).toEqual(Array(6).fill(null));
  await click(copyButton("Copy the Instagram post")[0]);
  expect(copyNotes()).toEqual(only(1, "Instagram post in English copied."));
});
