import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { button, keyInUrl, ok } from "./confirmSetup";
import { ms, renderIn, storedSponsorships, text } from "./helpers";
import { resetEachTest, router } from "./router";

const record = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));
vi.mock("../../lib/recordSponsorship", () => ({ recordSponsorship: record }));
const { ConfirmSponsorship } = await import("../../components/ConfirmSponsorship");
resetEachTest();

const choice = { campaignIds: ["milo-vaccines"], amount: 500 };

test("when the storage fails, an alert shows, and a retry with the same key works", async () => {
  record.mockReset().mockResolvedValue(ok);
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  const name = "Sahkan tajaan simulasi";
  renderIn("ms", <ConfirmSponsorship choice={choice} />);
  await act(async () => fireEvent.click(button(name)));
  expect(text(screen.getByRole("alert"))).toBe(ms.Sponsors.confirmError);
  expect(router.replace).not.toHaveBeenCalled();
  setItem.mockRestore();
  await act(async () => fireEvent.click(button(name)));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(storedSponsorships()).toHaveLength(1);
  expect(record.mock.calls.map((call) => call[1])).toEqual([keyInUrl(), keyInUrl()]);
});
