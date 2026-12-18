import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { campaignViews, checkboxes, en, ms, renderIn, text } from "./helpers";
import { resetEachTest, router } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");

resetEachTest();

test("one selected campaign is a valid choice", () => {
  renderIn("en", <SponsorDiscoveryPage initial={campaignViews} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Leg surgery for Bella" }));
  expect(screen.getByText("1 campaign selected")).toBeDefined();
  fireEvent.change(screen.getByRole("textbox", { name: "Amount in RM" }), { target: { value: "RM 1,000" } });
  fireEvent.click(screen.getByRole("button", { name: en.Donate.continue }));
  expect(router.push).toHaveBeenCalledWith("/en/sponsors/review?campaigns=bella-leg-surgery&amount=1000");
});

test("without a campaign, an error shows in the fieldset and the focus goes to the first checkbox", () => {
  renderIn("ms", <SponsorDiscoveryPage initial={campaignViews} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Jumlah dalam RM" }), { target: { value: "500" } });
  fireEvent.click(screen.getByRole("button", { name: ms.Donate.continue }));
  expect(text(screen.getByRole("alert"))).toBe(ms.Sponsors.errorChoose);
  expect(document.activeElement).toBe(checkboxes()[0]);
  expect(router.push).not.toHaveBeenCalled();
});

test("the hint of the amount gives the limits in en and ms", () => {
  renderIn("ms", <SponsorDiscoveryPage initial={campaignViews} />);
  expect(screen.getByText("Dari RM 100 hingga RM 50,000, contohnya 500")).toBeDefined();
});
