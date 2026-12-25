import { vi } from "vitest";

const { fetchKit, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, kitStatus, renderKit, toggle } from "./helpers";

beforeEach(() => {
  fetchKit.mockReset();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

test("while the job runs, the kit shows the wait and reads again after 2 s, then shows the posts", async () => {
  fetchKit.mockResolvedValueOnce({ state: "in_progress" }).mockResolvedValueOnce(readyKit());
  renderKit();
  await toggle(true);
  expect(kitStatus().textContent).toBe("We are making the posts. This takes a few seconds.");
  await wait(1999);
  expect(fetchKit).toHaveBeenCalledTimes(1);
  await wait(1);
  expect(fetchKit.mock.calls).toEqual([["paws-haven-kl", "milo-vaccines", false], ["paws-haven-kl", "milo-vaccines", false]]);
  expect(screen.getAllByRole("listitem")).toHaveLength(6);
  expect(kitStatus().textContent).toBe("");
});

test.each([
  ["the API does not answer", null],
  ["the job failed", { state: "failed" } as const],
])("when %s, the kit shows the error and Try again runs the job again", async (_, answer) => {
  fetchKit.mockResolvedValueOnce(answer).mockResolvedValueOnce(readyKit());
  renderKit("ms");
  await toggle(true);
  expect(kitStatus().textContent).toBe("Maaf, kami tidak dapat menunjukkan hantaran sekarang.");
  await click(screen.getByRole("button", { name: "Cuba lagi" }));
  expect(fetchKit).toHaveBeenLastCalledWith("paws-haven-kl", "milo-vaccines", true);
  expect(screen.getAllByRole("listitem")).toHaveLength(6);
  expect(document.activeElement?.tagName).toBe("SUMMARY");
});
