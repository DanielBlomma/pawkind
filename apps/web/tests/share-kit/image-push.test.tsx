import { vi } from "vitest";

const { fetchKit } = await vi.hoisted(() => import("./mocks"));
const { held, image, makeImage, saved, setUpImages } = await vi.hoisted(() => import("./imageMocks"));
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

const square = () => screen.getByRole<HTMLButtonElement>("button", { name: "Download square image" });
const said = () => square().nextElementSibling?.textContent;

test("a second push, also after a close and an open, does not download two times", async () => {
  renderKit();
  await toggle(true);
  const finish = held();
  square().focus();
  await click(square());
  expect([said(), square().getAttribute("aria-disabled")]).toEqual(["We are making the image.", "true"]);
  await click(square());
  await toggle(false);
  await toggle(true);
  await click(square());
  await act(async () => finish(image()));
  expect(saved).toEqual(["Milo-square.jpg = blob:3"]);
  expect([said(), square().getAttribute("aria-disabled")]).toEqual(["Square image downloaded.", null]);
  expect(document.activeElement).toBe(square());
  await click(square());
  expect(saved).toHaveLength(2);
});
