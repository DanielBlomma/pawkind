import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { campaignViews, checkboxes, en, renderIn } from "./helpers";
import { resetEachTest, router } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");

resetEachTest();

test.each([
  ["", "Enter the amount in RM"],
  ["99", "The amount is too small. Enter an amount from RM 100 to RM 50,000"],
  ["50001", "The amount is too large. Enter an amount from RM 100 to RM 50,000"],
  ["abc", "Enter the amount as a number, for example 25 or 25.50"],
])("the amount %j shows its error at the field and gets the focus", (value, error) => {
  renderIn("en", <SponsorDiscoveryPage initial={campaignViews} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Vaccines for Milo" }));
  const field = screen.getByRole("textbox", { name: "Amount in RM" });
  fireEvent.change(field, { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: en.Donate.continue }));
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByText(error)).toBeDefined();
  expect(document.activeElement).toBe(field);
  expect(router.push).not.toHaveBeenCalled();
});

test("the page reads the selection and the amount from the URL, so Change and Back keep them", () => {
  router.search = "?campaigns=lucky-rescue,milo-vaccines&amount=500";
  renderIn("en", <SponsorDiscoveryPage initial={campaignViews} />);
  expect(checkboxes().filter((box) => box.checked).map((box) => box.value)).toEqual(["milo-vaccines", "lucky-rescue"]);
  expect((screen.getByRole("textbox", { name: "Amount in RM" }) as HTMLInputElement).value).toBe("500");
});
