import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { apiView } from "../api-pages/apiView";
import { text } from "../helpers/renderIn";
import { api, renderDiscover } from "./page";

afterEach(cleanup);

const milo = { ...apiView, campaign: { ...apiView.campaign, id: "milo-vaccines", raised: 120, target: 500 } };
const story = () => within(document.querySelector<HTMLElement>("#story")!);

test("Chapter 02 is Milo's demo story with the amount of the API and four scenes", async () => {
  api.list.mockResolvedValue([apiView, milo]);
  await renderDiscover("en");
  expect(story().getByRole("heading", { level: 3 }).textContent).toBe("Vaccines for Milo");
  expect(text(document.querySelector("[data-pk-mask='featured-amount']")!)).toBe("RM 120 raised of RM 50024% funded");
  expect(story().getByRole("img").getAttribute("aria-label")).toMatch(/^Demo photo/);
  expect(story().getByText("Demo")).toBeDefined();
  expect(story().getByRole("link", { name: "Read Milo's story" }).getAttribute("href")).toBe("/en/campaigns/milo-vaccines");
  expect(story().getByRole("link", { name: "Donate to Milo" }).getAttribute("href")).toBe("/en/campaigns/milo-vaccines/donate");
  const scenes = story().getAllByRole("listitem").map((scene) => scene.querySelector(".story-scene-title")?.textContent);
  expect(scenes).toEqual(["Arrived", "Health check done", "First vaccine", "Second vaccine"]);
});

test("when the API does not answer, Chapter 02 shows the error of the list", async () => {
  api.list.mockResolvedValue(null);
  await renderDiscover("ms");
  expect(story().getByText("Maaf, kami tidak dapat menunjukkan kempen sekarang.")).toBeDefined();
  expect(document.querySelector("[data-pk-mask='featured-amount']")).toBeNull();
  expect(screen.getByRole("link", { name: "Derma kepada Milo" })).toBeDefined();
});
