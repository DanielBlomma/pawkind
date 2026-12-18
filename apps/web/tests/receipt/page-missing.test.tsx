import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DonateReceiptPage } from "../../components/DonateReceiptPage";
import { findCampaignView } from "../../lib/campaigns";
import { saveReceipt } from "../../lib/saveReceipt";
import { renderIn } from "../helpers/renderIn";

const milo = findCampaignView("milo-vaccines")!;
const ref = "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80";
beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test.each([["an unknown reference", "SIM-NONE-NONE"], ["no reference", ""]])("%s shows that the receipt is not found", async (_, reference) => {
  saveReceipt(ref, { campaignId: "bella-leg-surgery", amount: 20 });
  await act(async () => renderIn("en", <DonateReceiptPage view={milo} reference={reference} />));
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["We cannot find this receipt"]);
  expect(screen.getByRole("link", { name: "Back to the campaign" }).getAttribute("href")).toBe("/en/campaigns/milo-vaccines");
  expect(document.querySelector(".donate-summary")).toBeNull();
});
