import { vi } from "vitest";

const { fetchKit, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, copyButton, openKit, setClipboard } from "./helpers";

const scroll = vi.fn();
beforeEach(() => {
  fetchKit.mockReset().mockResolvedValue(readyKit());
  scroll.mockReset();
  Object.defineProperty(Element.prototype, "scrollIntoView", { value: scroll, configurable: true });
});
afterEach(() => {
  cleanup();
  setClipboard(undefined);
});

/** The Copy button is at the bottom of the window (jsdom: 768 px high), or below it. */
function place(button: HTMLButtonElement, top: number) {
  button.getBoundingClientRect = () => ({ top, bottom: top + 44 }) as DOMRect;
}

test.each([
  ["a copy", { writeText: vi.fn().mockResolvedValue(undefined) }],
  ["a blocked copy", undefined],
])("after %s, the note scrolls into view just enough when its button is in view", async (_, clipboard) => {
  setClipboard(clipboard);
  await openKit("en");
  const button = copyButton("Copy the Facebook post")[0];
  place(button, window.innerHeight - 50);
  await click(button);
  expect(scroll).toHaveBeenCalledTimes(1);
  expect(scroll.mock.contexts[0]).toBe(button.nextElementSibling);
  expect(scroll).toHaveBeenCalledWith({ block: "nearest" });
});

test("the page does not scroll when the button is not in view", async () => {
  setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
  await openKit("en");
  const button = copyButton("Copy the Facebook post")[0];
  place(button, 2000);
  await click(button);
  expect(scroll).not.toHaveBeenCalled();
});
