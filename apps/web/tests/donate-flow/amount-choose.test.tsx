import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { formatMoney } from "../../lib/money";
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
const replaceState = setUpAmountStep(router);

test("a preset amount goes to the review page, and the amount step URL keeps it for Back", () => {
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  fireEvent.click(screen.getByRole("radio", { name: formatMoney(50, "en") }));
  fireEvent.click(screen.getByRole("button", { name: "Continue to check" }));
  expect(replaceState).toHaveBeenCalledWith(null, "", "?amount=50");
  expect(router.push).toHaveBeenCalledWith("/en/campaigns/milo-vaccines/donate/review?amount=50");
  expect(screen.queryByRole("alert")).toBeNull();
});

test("without a choice, an alert asks for an amount and the focus goes to the first radio", () => {
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  fireEvent.click(screen.getByRole("button", { name: "Continue to check" }));
  const alert = screen.getByRole("alert");
  expect(text(alert)).toBe("Choose an amount, or choose Another amount and enter it");
  expect(screen.getByRole("group").getAttribute("aria-describedby")).toBe(alert.id);
  expect(document.activeElement).toBe(screen.getByRole("radio", { name: formatMoney(20, "en") }));
  expect(router.push).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("radio", { name: formatMoney(20, "en") }));
  expect(screen.queryByRole("alert")).toBeNull();
});
