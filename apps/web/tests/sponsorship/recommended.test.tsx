import { fireEvent, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { campaignViews, checkboxes, renderIn, sponsorOpportunities, text } from "./helpers";
import { resetEachTest } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");

resetEachTest();

const section = () => screen.getByRole("region", { name: "Recommended for you" });
const cards = () => within(section()).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);

test("the recommendations show above the full list with their rules, and the full list keeps each campaign", () => {
  renderIn("en", <SponsorDiscoveryPage initial={campaignViews} />);
  fireEvent.change(screen.getByRole("combobox", { name: "Type of help" }), { target: { value: "medical" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Amount in RM" }), { target: { value: "400" } });

  expect(cards()).toEqual(["Vaccines for Milo", "Eye treatment for Rimau", "Leg surgery for Bella"]);
  const milo = within(section()).getAllByRole("listitem")[0];
  expect(within(milo).getAllByRole("listitem").map(text)).toEqual([
    "Same type of help as your choice: Medical care",
    "The need is verified",
    "The remaining need of RM 380 is within your amount",
  ]);
  expect(checkboxes().map((b) => b.value)).toEqual(["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"]);
  expect(section().compareDocumentPosition(checkboxes()[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

  fireEvent.change(screen.getByRole("combobox", { name: "Type of help" }), { target: { value: "" } });
  expect(checkboxes()).toHaveLength(sponsorOpportunities.length);
});
