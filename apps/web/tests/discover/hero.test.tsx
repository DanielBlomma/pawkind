import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { apiView } from "../api-pages/apiView";
import { text } from "../helpers/renderIn";
import { api, renderDiscover } from "./page";

afterEach(cleanup);

const funded = { ...apiView, campaign: { ...apiView.campaign, id: "funded", raised: 777 } };
const johor = { ...apiView, shelter: { id: "johor-shelter", name: "J", location: "johor" as const } };
const field = (name: string) => text(document.querySelector(`[data-pk-mask="${name}"]`)!);
const hero = () => within(document.querySelector<HTMLElement>(".discover-hero")!);

test("the hero has the artifact text, and the bar has the API counts and places", async () => {
  api.list.mockResolvedValue([johor, apiView, funded]);
  await renderDiscover("en");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Every animal has a story. Help write the next scene.");
  expect(document.querySelector("[data-pk-mask='hero-campaigns']")?.textContent).toBe("●\u00a0 Live · 2 open campaigns");
  expect(field("hero-shelters")).toBe("2 shelters · Penang · Johor");
  expect(hero().getByRole("link", { name: "Find an animal to help" }).getAttribute("href")).toBe("#campaigns");
  expect(hero().getByRole("link", { name: "Watch Milo's story" }).getAttribute("href")).toBe("#story");
});

test("when the API does not answer, the bar has no counts", async () => {
  api.list.mockResolvedValue(null);
  await renderDiscover("ms");
  expect(document.querySelector("[data-pk-mask^='hero-']")).toBeNull();
  expect(document.querySelector(".hero-bar")?.textContent).toBe("Tatal ↓");
});

test("the hero photo is decoration with a visible Demo label", async () => {
  api.list.mockResolvedValue([apiView]);
  await renderDiscover("en");
  expect(document.querySelector(".hero-photo")?.getAttribute("aria-hidden")).toBe("true");
  expect(document.querySelector(".discover-hero .demo-tag")?.textContent).toBe("Demo");
});
