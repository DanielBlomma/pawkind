import { cleanup, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { apiView } from "../api-pages/apiView";
import { text } from "../helpers/renderIn";
import { api, renderDiscover } from "./page";

afterEach(cleanup);

const field = (name: string) => text(document.querySelector(`[data-pk-mask="${name}"]`)!);
const shelter = (id: string, place: string | null) => ({ id, name: id, place, campaigns: 0 });

test("the bar counts the shelter list, with its places, and the count links to the map chapter", async () => {
  api.list.mockResolvedValue([apiView]);
  api.shelters.mockResolvedValueOnce([shelter("j", "johor"), shelter("p", "penang")]);
  await renderDiscover("en");
  expect(field("hero-shelters")).toBe("2 shelters · Penang · Johor");
  const hero = within(document.querySelector<HTMLElement>(".discover-hero")!);
  expect(hero.getByRole("link", { name: "2 shelters · Penang · Johor" }).getAttribute("href")).toBe("#map");
  expect(document.getElementById("map")).not.toBeNull();
});

test("a shelter with no campaign counts, and a shelter with no place adds no place", async () => {
  api.list.mockResolvedValue([apiView]);
  api.shelters.mockResolvedValueOnce([shelter("a", "sabah"), shelter("b", null), shelter("c", "penang")]);
  await renderDiscover("ms");
  expect(field("hero-shelters")).toBe("3 pusat perlindungan · Pulau Pinang · Sabah");
});

test("the hero, the map heading and the list count the same shelters", async () => {
  api.list.mockResolvedValue([apiView]);
  api.shelters.mockResolvedValueOnce([shelter("a", "johor"), shelter("b", null), shelter("c", "sabah")]);
  await renderDiscover("en");
  expect(field("hero-shelters")).toMatch(/^3 shelters/);
  expect(field("map-count")).toBe("Three shelters.");
  expect(document.querySelectorAll(".map-row")).toHaveLength(3);
});
