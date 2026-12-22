import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownUpdateActions", () => ({ publishOwnUpdate: mocks.publish }));

import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { texts, toPreview } from "../campaign-update/form";
import { renderOwn } from "../campaign-update/own";
import { button, field } from "../new-campaign/helpers";

afterEach(cleanup);

/** B-33 T3: an update above the rate limit shows an alert, and Change gives back the typed text. */
test.each(["en", "ms"] as const)("in %s, a 429 update shows the too-many alert and keeps the text", async (locale) => {
  const t = texts(locale);
  mocks.publish.mockReset().mockResolvedValue("tooMany");
  renderOwn(locale);
  await toPreview(locale, "Bella walks.");
  act(() => button(t.publish).click());
  expect((await screen.findByRole("alert")).textContent).toBe(t.publishTooMany);
  expect(mocks.push).not.toHaveBeenCalled();
  act(() => button(t.change).click());
  expect(field(t.textLabel).value).toBe("Bella walks.");
});
