import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { campaignViews, checkboxes, en, renderIn, sponsorOpportunities, text } from "./helpers";
import { resetEachTest, router } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");

resetEachTest();

test("the category filter shows only campaigns of that type of help, and the selection stays when the filter changes", () => {
  renderIn("en", <SponsorDiscoveryPage initial={campaignViews} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([en.Sponsors.title]);
  expect(checkboxes()).toHaveLength(sponsorOpportunities.length);

  fireEvent.click(screen.getByRole("checkbox", { name: "Sterilisation for Max" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Type of help" }), { target: { value: "medical" } });
  expect(checkboxes().map((box) => box.value)).toEqual(["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"]);
  expect(text(screen.getByText("3 campaigns found"))).toBe("3 campaigns found");
  expect(screen.getByText("3 campaigns found").getAttribute("role")).toBe("status");
  expect(screen.getByText("Why it shows: Medical care, and it still needs RM 380")).toBeDefined();

  fireEvent.click(screen.getByRole("checkbox", { name: "Vaccines for Milo" }));
  expect(screen.getByText("2 campaigns selected")).toBeDefined();
  fireEvent.change(screen.getByRole("textbox", { name: "Amount in RM" }), { target: { value: "500" } });
  fireEvent.click(screen.getByRole("button", { name: en.Donate.continue }));
  expect(router.push).toHaveBeenCalledWith("/en/sponsors/review?campaigns=milo-vaccines,max-sterilisation&amount=500");
  expect(window.location.search).toBe("?campaigns=milo-vaccines,max-sterilisation&amount=500");
});
