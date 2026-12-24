import { vi } from "vitest";

const { fetchKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { renderKit, toggle } from "./helpers";

beforeEach(() => {
  fetchKit.mockReset();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const tryAgain = () => screen.queryByRole<HTMLButtonElement>("button", { name: "Try again" });

test("a closed kit stops the reads, and the open kit reads again", async () => {
  fetchKit.mockResolvedValue({ state: "in_progress" });
  renderKit();
  await toggle(true);
  await toggle(false);
  await wait(10_000);
  expect(fetchKit).toHaveBeenCalledTimes(1);
  await toggle(true);
  await toggle(true);
  expect(fetchKit).toHaveBeenCalledTimes(2);
  expect(tryAgain()).toBeNull();
});
