import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderIn, storedSponsorships } from "./helpers";
import { resetEachTest, router } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { ConfirmSponsorship } = await import("../../components/ConfirmSponsorship");

resetEachTest();

test("a double click on Confirm keeps one sponsorship and opens its confirmation one time", () => {
  window.history.replaceState(null, "", "/en/sponsors/review?campaigns=milo-vaccines,lucky-rescue&amount=500");
  renderIn("en", <ConfirmSponsorship choice={{ campaignIds: ["milo-vaccines", "lucky-rescue"], amount: 500 }} />);
  const button = screen.getByRole("button", { name: "Confirm simulated sponsorship" });
  fireEvent.click(button);
  fireEvent.click(button);
  fireEvent.submit(button.closest("form")!);
  const stored = storedSponsorships();
  expect(stored).toHaveLength(1);
  expect(stored[0].parts).toEqual([
    { campaignId: "milo-vaccines", amount: 250 },
    { campaignId: "lucky-rescue", amount: 250 },
  ]);
  expect(router.replace).toHaveBeenCalledTimes(1);
  expect(router.replace).toHaveBeenCalledWith(`/en/sponsors/confirmation?ref=${stored[0].reference}`);
  expect(window.location.search).toBe(`?campaigns=milo-vaccines,lucky-rescue&amount=500&ref=${stored[0].reference}`);
});
