import { screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { en, renderIn, text } from "./helpers";
import { resetEachTest } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { SponsorReviewPage } = await import("../../components/SponsorReviewPage");
const { SponsorConfirmationPage } = await import("../../components/SponsorConfirmationPage");

resetEachTest();

test("the review page shows Simulated, the part for each campaign and the total", () => {
  renderIn("en", <SponsorReviewPage choice={{ campaignIds: ["milo-vaccines", "bella-leg-surgery", "lucky-rescue"], amount: 100 }} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Check your sponsorship"]);
  expect(within(document.querySelector<HTMLElement>(".donate-notice")!).getByText("Simulated")).toBeDefined();
  const cells = [...document.querySelectorAll(".donate-summary dt, .donate-summary dd")].map(text);
  expect(cells).toEqual([
    "Vaccines for Milo – Paws Haven KL",
    "RM 33.34",
    "Leg surgery for Bella – Selangor Stray Care",
    "RM 33.33",
    "A safe place for Lucky – Johor Furry Friends",
    "RM 33.33",
    "Total",
    "RM 100",
  ]);
  const change = screen.getByRole("link", { name: "Change the sponsorship" });
  expect(change.getAttribute("href")).toBe("/en/sponsors?campaigns=milo-vaccines,bella-leg-surgery,lucky-rescue&amount=100");
});

test("an unknown reference shows that the sponsorship is not found", () => {
  renderIn("en", <SponsorConfirmationPage reference="SIM-NONE-NONE" />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([en.Sponsors.notFoundTitle]);
  expect(screen.getByRole("link", { name: en.Sponsors.newSponsorship }).getAttribute("href")).toBe("/en/sponsors");
});
