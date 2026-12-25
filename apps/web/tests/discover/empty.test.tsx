import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { apiView } from "../api-pages/apiView";
import { api, renderDiscover } from "./page";

afterEach(cleanup);

test("with an empty API list, the bar has no place separator and Chapter 02 has no Milo links", async () => {
  api.list.mockResolvedValue([]);
  await renderDiscover("en");
  expect(document.querySelector("[data-pk-mask='hero-shelters']")?.textContent).toBe("0 shelters");
  expect(screen.queryByRole("link", { name: "Read Milo's story" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Donate to Milo" })).toBeNull();
  expect(screen.getByText("Arrived")).toBeDefined();
});

test("when the API list has no Milo campaign, Chapter 02 has no amount and no Milo links", async () => {
  api.list.mockResolvedValue([apiView]);
  await renderDiscover("ms");
  expect(document.querySelector("[data-pk-mask='featured-amount']")).toBeNull();
  expect(screen.queryByRole("link", { name: "Baca kisah Milo" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Derma kepada Milo" })).toBeNull();
});
