import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { button, keyInUrl, ok } from "../sponsorship/confirmSetup";
import { en, ms, renderIn, storedSponsorships } from "../sponsorship/helpers";
import { resetEachTest, router } from "../sponsorship/router";

const record = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (importOriginal) =>
  (await import("../sponsorship/router")).mockNavigation(importOriginal),
);
vi.mock("../../lib/recordSponsorship", () => ({ recordSponsorship: record }));
const { ConfirmSponsorship } = await import("../../components/ConfirmSponsorship");
resetEachTest();

/** SR-02: the rate limit of the API gives an alert that a screen reader says, and no confirmation. */
test.each([
  ["en", en.Sponsors],
  ["ms", ms.Sponsors],
] as const)("in %s, a sponsorship above the limit shows the too-many alert", async (locale, messages) => {
  record.mockReset();
  record.mockResolvedValueOnce({ error: "tooMany" }).mockResolvedValueOnce(ok);
  renderIn(locale, <ConfirmSponsorship choice={{ campaignIds: ["milo-vaccines"], amount: 100 }} />);
  await act(async () => fireEvent.click(button(messages.confirm)));
  expect(screen.getByRole("alert").textContent).toBe(messages.apiTooMany);
  expect([router.replace.mock.calls, storedSponsorships()]).toEqual([[], []]);

  // A retry later sends the same key, so the API makes no second record.
  await act(async () => fireEvent.click(button(messages.confirm)));
  expect(record.mock.calls.map((call) => call[1])).toEqual([keyInUrl(), keyInUrl()]);
  expect(router.replace).toHaveBeenCalledTimes(1);
});
