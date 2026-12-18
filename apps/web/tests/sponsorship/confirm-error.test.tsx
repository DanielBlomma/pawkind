import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { button, keyInUrl, ok } from "./confirmSetup";
import { en, ms, renderIn, storedSponsorships } from "./helpers";
import { resetEachTest, router } from "./router";

const record = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));
vi.mock("../../lib/recordSponsorship", () => ({ recordSponsorship: record }));
const { ConfirmSponsorship } = await import("../../components/ConfirmSponsorship");
resetEachTest();

test.each([
  ["en", "the API rejects", { error: "rejected" }, en.Sponsors.apiRejected],
  ["ms", "the API does not answer", { error: "unavailable" }, ms.Sponsors.apiUnavailable],
  ["en", "the server action fails", new Error("Failed to fetch"), en.Sponsors.apiUnavailable],
] as const)(
  "in %s, when %s, an alert shows, no confirmation, and a retry sends the same key",
  async (locale, _, failure, message) => {
    record.mockReset();
    if (failure instanceof Error) record.mockRejectedValueOnce(failure);
    else record.mockResolvedValueOnce(failure);
    record.mockResolvedValueOnce(ok);
    const name = locale === "en" ? "Confirm simulated sponsorship" : "Sahkan tajaan simulasi";
    renderIn(locale, <ConfirmSponsorship choice={{ campaignIds: ["milo-vaccines"], amount: 100 }} />);
    await act(async () => fireEvent.click(button(name)));
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(router.replace).not.toHaveBeenCalled();
    expect(storedSponsorships()).toEqual([]);

    await act(async () => fireEvent.click(button(name)));
    expect(record.mock.calls.map((call) => call[1])).toEqual([keyInUrl(), keyInUrl()]);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(router.replace).toHaveBeenCalledTimes(1);
  },
);
