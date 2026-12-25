import { vi } from "vitest";

const { fetchKit } = await vi.hoisted(() => import("./mocks"));
const { held, image, live, makeImage, saved, setUpImages } = await vi.hoisted(() => import("./imageMocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));
vi.mock("../../lib/shareImage/makeShareImage", () => ({ makeShareImage: makeImage }));

import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, details, renderKit, toggle } from "./helpers";

beforeEach(() => {
  setUpImages();
  fetchKit.mockReset().mockResolvedValue({ state: "failed" });
});
afterEach(cleanup);

const square = () => screen.getByRole<HTMLButtonElement>("button", { name: "Download square image" });
const preview = () => document.querySelector(".share-image-preview")!;

test("a slow first preview does not replace the image of a download", async () => {
  const finish = held();
  renderKit();
  await toggle(true);
  await click(square());
  const shown = preview().querySelector("img")!.src;
  expect(saved).toEqual([`Milo-square.jpg = ${shown}`]);
  await act(async () => finish(image()));
  expect(preview().querySelector("img")!.src).toBe(shown);
});

test("a kit that opens again makes no new preview, and the object URLs end with the page", async () => {
  renderKit();
  await toggle(true);
  await toggle(false);
  await toggle(true);
  expect(makeImage).toHaveBeenCalledTimes(2);
  expect(details().querySelectorAll(".share-image-preview img")).toHaveLength(2);
  cleanup();
  expect(live.size).toBe(0);
});
