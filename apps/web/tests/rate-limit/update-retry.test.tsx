import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownUpdateActions", () => ({ publishOwnUpdate: mocks.publish }));

import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { texts, toPreview } from "../campaign-update/form";
import { renderOwn } from "../campaign-update/own";
import { button } from "../new-campaign/helpers";

afterEach(cleanup);

/** B-33 T3: a second 429 gives a new alert element, so that a screen reader announces it again. */
test("a second 429 update shows a new alert", async () => {
  const t = texts("en");
  let answer: (result: string) => void = () => {};
  mocks.publish.mockReset().mockResolvedValueOnce("tooMany");
  mocks.publish.mockReturnValueOnce(new Promise((done) => (answer = done)));
  renderOwn("en");
  await toPreview("en", "Bella walks.");
  act(() => button(t.publish).click());
  const first = await screen.findByRole("alert");
  act(() => button(t.publish).click());
  expect(screen.queryByRole("alert")).toBeNull();
  await act(async () => answer("tooMany"));
  const second = await screen.findByRole("alert");
  expect([second.textContent, second === first]).toEqual([t.publishTooMany, false]);
});
