import { act, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { localDate } from "../../lib/reference";
import { button, keyInUrl, sponsorship } from "./confirmSetup";
import { renderIn, storedSponsorships } from "./helpers";
import { resetEachTest, router } from "./router";

const record = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));
vi.mock("../../lib/recordSponsorship", () => ({ recordSponsorship: record }));
const { ConfirmSponsorship } = await import("../../components/ConfirmSponsorship");
resetEachTest();

const choice = { campaignIds: ["milo-vaccines", "lucky-rescue"], amount: 500 };

test("a double click sends one request with the key in the URL, and keeps the record of the API", async () => {
  let answer = (value: unknown) => value;
  record.mockReset().mockImplementation(() => new Promise((resolve) => (answer = resolve)));
  window.history.replaceState(null, "", "/en/sponsors/review?campaigns=milo-vaccines,lucky-rescue&amount=500");
  renderIn("en", <ConfirmSponsorship choice={choice} />);
  fireEvent.click(button());
  fireEvent.click(button("Confirming…"));
  fireEvent.submit(button("Confirming…").closest("form")!);
  expect(record).toHaveBeenCalledTimes(1);
  expect(record).toHaveBeenCalledWith(choice, keyInUrl());
  expect(window.location.search).toMatch(/^\?campaigns=milo-vaccines,lucky-rescue&amount=500&key=[0-9a-f-]{36}$/);

  await act(async () => answer({ sponsorship }));
  const parts = choice.campaignIds.map((campaignId) => ({
    campaignId,
    amount: 250,
  }));
  const date = localDate(new Date(sponsorship.createdAt));
  expect(storedSponsorships()).toEqual([{ reference: sponsorship.reference, amount: 500, parts, date }]);
  expect(router.replace).toHaveBeenCalledTimes(1);
  expect(router.replace).toHaveBeenCalledWith(`/en/sponsors/confirmation?ref=${sponsorship.reference}`);
});
