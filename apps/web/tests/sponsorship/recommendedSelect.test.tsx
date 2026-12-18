import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { campaignViews, renderIn } from "./helpers";
import { resetEachTest } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");

resetEachTest();

const box = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement;

test("a recommendation and its checkbox in the full list select the same campaign, in both directions", () => {
  renderIn("en", <SponsorDiscoveryPage initial={campaignViews} />);
  const button = screen.getByRole("button", { name: "Select Sterilisation for Max" });
  expect(button.getAttribute("aria-pressed")).toBe("false");

  fireEvent.click(button);
  expect(box("Sterilisation for Max").checked).toBe(true);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(button.textContent).toBe("Selected Sterilisation for Max");
  expect(screen.getByText("1 campaign selected")).toBeDefined();

  fireEvent.click(box("Sterilisation for Max"));
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(button.textContent).toBe("Select Sterilisation for Max");
  fireEvent.click(box("Sterilisation for Max"));
  expect(button.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(button);
  expect(box("Sterilisation for Max").checked).toBe(false);
});
