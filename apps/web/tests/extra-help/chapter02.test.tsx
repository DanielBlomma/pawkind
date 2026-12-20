import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { api, renderDiscover } from "../discover/page";
import { label, view } from "./views";

afterEach(cleanup);

const featured = () => within(document.querySelector<HTMLElement>(".discover-featured")!);

test.each(["en", "ms"] as const)("in %s, Chapter 02 shows the labelled campaign with the smallest id", async (locale) => {
  api.list.mockResolvedValue([view("d", false), view("c", true), view("b", true), view("a")]);
  api.campaign.mockImplementation(async (id: string) => view(id, id !== "a"));
  await renderDiscover(locale);
  expect(api.campaign).toHaveBeenLastCalledWith("b");
  expect(featured().getByRole("heading", { level: 2 }).textContent).toMatch(/ b$/);
  expect(featured().getByText(label[locale])).toBeDefined();
});

test.each([
  ["no campaign has the label", [view("a", false), view("b")]],
  ["the list fails", null],
])("when %s, Chapter 02 shows milo-vaccines", async (_, list) => {
  api.list.mockResolvedValue(list);
  api.campaign.mockResolvedValue(view("milo-vaccines", false));
  await renderDiscover("en");
  expect(api.campaign).toHaveBeenLastCalledWith("milo-vaccines");
  expect(featured().queryByText(label.en)).toBeNull();
});

test("the Chapter 03 list keeps the order and each campaign of the API", async () => {
  const list = [view("d", false), view("c", true), view("b", true), view("a")];
  api.list.mockResolvedValue(list);
  api.campaign.mockResolvedValue(view("b", true));
  await renderDiscover("en");
  const cards = within(document.querySelector<HTMLElement>(".browse-list")!).getAllByRole("listitem");
  expect(cards.map((card) => within(card).getByRole("heading").textContent)).toEqual(["Name d", "Name c", "Name b", "Name a"]);
  expect(screen.getByText("4 campaigns found")).toBeDefined();
});
