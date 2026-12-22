import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { setUpAmountStep } from "./amountSetup";

// A unit test has no router of Next.js.
const router = vi.hoisted(() => ({ push: vi.fn(), search: "" }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(router.search),
}));

const { DonationAmountForm } = await import("../../components/DonationAmountForm");
const replaceState = setUpAmountStep(router);

test("a valid other amount goes to the review page", () => {
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  fireEvent.click(screen.getByRole("radio", { name: "Another amount" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Amount in RM" }), { target: { value: "RM 25.50" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue to check" }));
  expect(replaceState).toHaveBeenCalledWith(null, "", "?amount=25.5");
  expect(router.push).toHaveBeenCalledWith("/en/campaigns/milo-vaccines/donate/review?amount=25.5");
});

test.each([
  ["5", "5"],
  ["10000", "10000"],
  ["1,000.50", "1000.5"],
])("the amount %j is valid and goes to the review page", (input, amount) => {
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  fireEvent.click(screen.getByRole("radio", { name: "Another amount" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Amount in RM" }), { target: { value: input } });
  fireEvent.click(screen.getByRole("button", { name: "Continue to check" }));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(router.push).toHaveBeenCalledWith(`/en/campaigns/milo-vaccines/donate/review?amount=${amount}`);
});
