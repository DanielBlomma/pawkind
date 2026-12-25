import { vi } from "vitest";

const { fetchKit } = await vi.hoisted(() => import("./mocks"));
const { held, image, live, makeImage, saved, setUpImages } = await vi.hoisted(() => import("./imageMocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));
vi.mock("../../lib/shareImage/makeShareImage", () => ({ makeShareImage: makeImage }));

import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, renderKit, toggle } from "./helpers";

beforeEach(() => {
  setUpImages();
  fetchKit.mockReset().mockResolvedValue({ state: "failed" });
});
afterEach(cleanup);

test("a preview that is ready after the shelter left the page keeps no object URL", async () => {
  const finish = held();
  renderKit();
  await toggle(true);
  cleanup();
  await act(async () => finish(image()));
  expect(live.size).toBe(0);
});

test("a download that is ready after the shelter left the page saves no file and keeps no object URL", async () => {
  renderKit();
  await toggle(true);
  const finish = held();
  await click(screen.getByRole<HTMLButtonElement>("button", { name: "Download square image" }));
  cleanup();
  await act(async () => finish(image()));
  expect(saved).toEqual([]);
  expect(live.size).toBe(0);
});
