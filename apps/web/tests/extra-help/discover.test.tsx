import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { api, renderDiscover } from "../discover/page";
import { label, view } from "./views";

afterEach(cleanup);

const cards = () => within(document.querySelector<HTMLElement>(".browse-list")!).getAllByRole("listitem");

test.each(["en", "ms"] as const)("in %s, each labelled card shows the label; Chapter 01 stays Milo", async (locale) => {
  api.list.mockResolvedValue([view("d", false), view("c", true), view("b", true), view("a")]);
  await renderDiscover(locale);
  const labelled = cards().filter((card) => within(card).queryByText(label[locale]));
  const name = locale === "en" ? "Name" : "Nama";
  expect(labelled.map((card) => within(card).getByRole("heading").textContent)).toEqual([`${name} c`, `${name} b`]);
  expect(within(document.querySelector<HTMLElement>("#story")!).queryByText(label[locale])).toBeNull();
});

test("the campaign list keeps the order and each campaign of the API", async () => {
  api.list.mockResolvedValue([view("d", false), view("c", true), view("b", true), view("a")]);
  await renderDiscover("en");
  expect(cards().map((card) => within(card).getByRole("heading").textContent)).toEqual(["Name d", "Name c", "Name b", "Name a"]);
  expect(screen.getByText("4 campaigns found")).toBeDefined();
});
