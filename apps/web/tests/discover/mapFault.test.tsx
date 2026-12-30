import { cleanup, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import messages from "../../messages/en.json";
import { api, renderDiscover } from "./page";

afterEach(cleanup);

const t = messages.DiscoverMap;
const kl = { id: "paws-haven-kl", name: "Paws Haven KL", place: "kuala-lumpur", campaigns: 3 };

/** The map part of Discover for these answers of the API. null: the API failed. */
async function mapPart(list: unknown, shelters: unknown) {
  api.list.mockResolvedValue(list);
  api.shelters.mockResolvedValueOnce(shelters);
  await renderDiscover("en");
  return within(document.getElementById("map")!);
}

test("when only the campaigns fail, the map keeps the shelters, and the card says nothing about campaigns", async () => {
  const map = await mapPart(null, [kl]);
  expect(map.getByText("One shelter.")).toBeDefined();
  expect(document.querySelectorAll(".map-row, .map-dot")).toHaveLength(2);
  expect(map.getByRole("heading", { name: kl.name })).toBeDefined();
  expect(map.getByRole("link", { name: t.visit }).getAttribute("href")).toBe("/en/shelter/paws-haven-kl");
  expect(document.querySelectorAll(".map-entry")).toHaveLength(0);
  expect([map.queryByText(t.none), map.queryByText(t.error)]).toEqual([null, null]);
});

test("when the API gives no campaign, the card says that there are none", async () => {
  expect((await mapPart([], [kl])).getByText(t.none)).toBeDefined();
});

test("when the shelters fail, the map part shows its error", async () => {
  const map = await mapPart([], null);
  expect(map.getByText(t.error)).toBeDefined();
  expect(document.querySelectorAll(".map-row, .map-dot, .map-card")).toHaveLength(0);
});
