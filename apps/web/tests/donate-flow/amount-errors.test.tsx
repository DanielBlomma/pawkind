import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderIn, text } from "../helpers/renderIn";
import { setUpAmountStep } from "./amountSetup";

// A unit test has no router of Next.js.
const router = vi.hoisted(() => ({ push: vi.fn(), search: "" }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(router.search),
}));

const { DonationAmountForm } = await import("../../components/DonationAmountForm");
setUpAmountStep(router);

test.each([
  ["", "Enter the amount in RM"],
  ["abc", "Enter the amount as a number, for example 25 or 25.50"],
  ["25,50", "Use a full stop for cents, for example 25.50"],
  ["4.99", "The amount is too small. Enter an amount from RM 5 to RM 10,000"],
  ["10000.01", "The amount is too large. Enter an amount from RM 5 to RM 10,000"],
])("another amount %j shows the alert %j on the field", (input, message) => {
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  fireEvent.click(screen.getByRole("radio", { name: "Another amount" }));
  const field = screen.getByRole("textbox", { name: "Amount in RM" });
  expect(field.getAttribute("inputmode")).toBe("decimal");
  fireEvent.change(field, { target: { value: input } });
  fireEvent.click(screen.getByRole("button", { name: "Continue to check" }));

  const alert = screen.getByRole("alert");
  expect(text(alert)).toBe(message);
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(field.getAttribute("aria-describedby")).toContain(alert.id);
  expect(document.activeElement).toBe(field);
  expect(router.push).not.toHaveBeenCalled();

  fireEvent.change(field, { target: { value: "25" } });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(field.getAttribute("aria-invalid")).toBeNull();
});
