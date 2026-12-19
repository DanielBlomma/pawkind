import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownUpdateActions", () => ({ publishOwnUpdate: mocks.publish }));

import { act, cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { button } from "../new-campaign/helpers";
import { stored, texts, toPreview } from "./form";
import { renderOwn } from "./own";

beforeEach(() => sessionStorage.clear());
afterEach(() => (cleanup(), vi.clearAllMocks()));

test.each(["refused", "unavailable"])("when the API gives %s, the page shows an alert and does not open", async (result) => {
  mocks.publish.mockResolvedValue(result);
  renderOwn("en");
  await toPreview("en", "Bella walks.");
  act(() => button(texts("en").publish).click());
  expect((await screen.findByRole("alert")).textContent).toContain(texts("en").publishApiError);
  expect(mocks.push).not.toHaveBeenCalled();
  mocks.publish.mockResolvedValue("ok");
  act(() => button(texts("en").publish).click());
  await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1));
  expect(stored()).toEqual([]);
});

test("when the server action fails, the page shows the alert and the buttons work again", async () => {
  mocks.publish.mockRejectedValue(new TypeError("Failed to fetch"));
  renderOwn("en");
  await toPreview("en", "Bella walks.");
  act(() => button(texts("en").publish).click());
  expect((await screen.findByRole("alert")).textContent).toContain(texts("en").publishApiError);
  expect(button(texts("en").publish).disabled).toBe(false);
  expect(button(texts("en").change).disabled).toBe(false);
  expect(mocks.push).not.toHaveBeenCalled();
});
