import { vi } from "vitest";

const { fetchKit, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { description } from "../new-campaign/helpers";
import { details, renderKit, toggle } from "./helpers";

beforeEach(() => fetchKit.mockReset());
afterEach(cleanup);

test("a closed kit reads nothing; the open kit reads the Share kit of the campaign of the demo shelter", async () => {
  fetchKit.mockResolvedValue(readyKit());
  renderKit();
  expect(details().open).toBe(false);
  expect(fetchKit).not.toHaveBeenCalled();
  await toggle(true);
  await screen.findByRole("heading", { level: 4, name: "In English" });
  expect(fetchKit).toHaveBeenCalledTimes(1);
  expect(fetchKit).toHaveBeenCalledWith("paws-haven-kl", "milo-vaccines", false);
  expect(description(details().querySelector("summary")!)).toBe("Milo");
  // One Copy button for each post. The language heading describes it.
  const buttons = screen.getAllByRole("button", { name: "Copy the TikTok post" });
  expect(buttons.map(description)).toEqual(["In English", "In Bahasa Melayu"]);
  expect(screen.getAllByRole("button", { name: /^Copy/ })).toHaveLength(6);
});
