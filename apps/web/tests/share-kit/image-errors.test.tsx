import { vi } from "vitest";

const { fetchKit } = await vi.hoisted(() => import("./mocks"));
const { makeImage, saved, setUpImages } = await vi.hoisted(() => import("./imageMocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));
vi.mock("../../lib/shareImage/makeShareImage", () => ({ makeShareImage: makeImage }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, renderKit, toggle } from "./helpers";

beforeEach(() => {
  setUpImages();
  fetchKit.mockReset().mockResolvedValue({ state: "failed" });
});
afterEach(cleanup);

const square = () => screen.getByRole<HTMLButtonElement>("button", { name: "Download square image" });
const said = () => square().nextElementSibling?.textContent;
const preview = () => document.querySelector(".share-image-preview")!;

test.each([null, "not-found"] as const)("when the image is %s, the kit says it, and a new push downloads the image", async (answer) => {
  makeImage.mockResolvedValueOnce(answer);
  renderKit();
  await toggle(true);
  expect(preview().textContent).toBe("No preview");
  makeImage.mockResolvedValueOnce(answer);
  await click(square());
  expect(said()).toBe("Sorry, we could not make the image. Push the button again.");
  expect(saved).toEqual([]);
  await click(square());
  expect(said()).toBe("Square image downloaded.");
  expect(saved).toHaveLength(1);
  expect(preview().querySelector("img")).not.toBeNull();
});
