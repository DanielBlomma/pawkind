import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { saveSponsorship } from "../../lib/sponsorship";
import { ms, renderIn, storedSponsorships, text } from "./helpers";
import { resetEachTest, router } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { ConfirmSponsorship } = await import("../../components/ConfirmSponsorship");

resetEachTest();

test("after a reload of the review page, Confirm uses the reference in the URL and keeps no second sponsorship", () => {
  const choice = { campaignIds: ["milo-vaccines"], amount: 500 };
  const first = saveSponsorship("SIM-AAAA-BBBB", choice);
  window.history.replaceState(null, "", "/en/sponsors/review?campaigns=milo-vaccines&amount=500&ref=SIM-AAAA-BBBB");
  renderIn("en", <ConfirmSponsorship choice={choice} />);
  fireEvent.click(screen.getByRole("button", { name: "Confirm simulated sponsorship" }));
  expect(storedSponsorships()).toEqual([first]);
  expect(router.replace).toHaveBeenCalledWith("/en/sponsors/confirmation?ref=SIM-AAAA-BBBB");
});

test("when the browser does not allow the storage, an alert shows and a second try works", () => {
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  renderIn("ms", <ConfirmSponsorship choice={{ campaignIds: ["milo-vaccines"], amount: 500 }} />);
  const button = screen.getByRole("button", { name: "Sahkan tajaan simulasi" });
  fireEvent.click(button);
  expect(text(screen.getByRole("alert"))).toBe(ms.Sponsors.confirmError);
  expect(router.replace).not.toHaveBeenCalled();
  setItem.mockRestore();
  fireEvent.click(button);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(storedSponsorships()).toHaveLength(1);
});
