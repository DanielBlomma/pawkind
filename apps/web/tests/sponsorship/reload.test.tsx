import { act, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { button, ok, sponsorship } from "./confirmSetup";
import { renderIn, storedSponsorships } from "./helpers";
import { resetEachTest, router } from "./router";

const record = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));
vi.mock("../../lib/recordSponsorship", () => ({ recordSponsorship: record }));
const { ConfirmSponsorship } = await import("../../components/ConfirmSponsorship");
resetEachTest();

const choice = { campaignIds: ["milo-vaccines"], amount: 500 };

test("after a reload of the review page, Confirm sends the key that is in the URL", async () => {
  const key = "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b";
  record.mockReset().mockResolvedValue(ok);
  window.history.replaceState(null, "", `/en/sponsors/review?campaigns=milo-vaccines&amount=500&key=${key}`);
  renderIn("en", <ConfirmSponsorship choice={choice} />);
  await act(async () => fireEvent.click(button()));
  expect(record).toHaveBeenCalledWith(choice, key);
  expect(storedSponsorships()).toHaveLength(1);
  expect(router.replace).toHaveBeenCalledWith(`/en/sponsors/confirmation?ref=${sponsorship.reference}`);
});
