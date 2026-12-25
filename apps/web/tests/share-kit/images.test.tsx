import { vi } from "vitest";

const { fetchKit } = await vi.hoisted(() => import("./mocks"));
const { live, makeImage, saved, setUpImages } = await vi.hoisted(() => import("./imageMocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));
vi.mock("../../lib/shareImage/makeShareImage", () => ({ makeShareImage: makeImage }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { description } from "../new-campaign/helpers";
import { click, messages, renderKit, toggle } from "./helpers";

beforeEach(() => {
  setUpImages();
  // The posts never come: the images do not wait for them.
  fetchKit.mockReset().mockReturnValue(new Promise(() => {}));
});
afterEach(cleanup);

const files = { en: ["Milo-square.jpg", "Milo-vertical.jpg"], ms: ["Milo-segi-empat-sama.jpg", "Milo-menegak.jpg"] };

test.each(["en", "ms"] as const)("in %s, the open kit has two previews, and one push downloads each image", async (locale) => {
  const t = messages[locale].ShareKit.image;
  renderKit(locale);
  expect(makeImage).not.toHaveBeenCalled();
  await toggle(true);
  expect(makeImage.mock.calls.map(([id, size]) => [id, size])).toEqual([["milo-vaccines", "square"], ["milo-vaccines", "vertical"]]);
  expect(makeImage.mock.calls[0][2].locale).toBe(locale);
  const alt = (text: string) => text.replace("{picture}", "A drawing");
  expect(screen.getAllByRole("img").map((img) => img.getAttribute("alt"))).toEqual([alt(t.square.alt), alt(t.vertical.alt)]);
  for (const size of ["square", "vertical"] as const) {
    const button = screen.getByRole<HTMLButtonElement>("button", { name: t[size].download });
    expect(description(button)).toBe("Milo");
    await click(button);
    expect(button.nextElementSibling?.textContent).toBe(t[size].done);
  }
  expect(saved).toEqual([`${files[locale][0]} = blob:3`, `${files[locale][1]} = blob:4`]);
  expect([...live]).toEqual(["blob:3", "blob:4"]);
});
