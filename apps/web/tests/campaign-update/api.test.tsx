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

test.each(["en", "ms"] as const)("in %s, an approved own shelter publishes once in the API, not in the tab", async (locale) => {
  mocks.publish.mockResolvedValue("ok");
  renderOwn(locale);
  expect(screen.queryByLabelText(texts(locale).photoLabel)).toBeNull();
  await toPreview(locale, "  Bella walks. ");
  act(() => (button(texts(locale).publish).click(), button(texts(locale).publish).click()));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`/${locale}/campaigns/bella-leg-surgery#updates`));
  expect(mocks.publish.mock.calls).toEqual([["selangor-stray-care", "bella-leg-surgery", locale, "Bella walks."]]);
  expect(stored()).toEqual([]);
});
