import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { formatMoney } from "../../lib/money";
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
setUpAmountStep(router);

test("a preset amount from the URL selects its radio", () => {
  router.search = "amount=50";
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  expect((screen.getByRole("radio", { name: formatMoney(50, "en") }) as HTMLInputElement).checked).toBe(true);
  expect(screen.queryByRole("textbox")).toBeNull();
});

test("another amount from the URL selects Another amount and fills in the field", () => {
  router.search = "amount=25.5";
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  expect((screen.getByRole("radio", { name: "Another amount" }) as HTMLInputElement).checked).toBe(true);
  expect((screen.getByRole("textbox", { name: "Amount in RM" }) as HTMLInputElement).value).toBe("25.5");
});

test("an invalid amount in the URL selects nothing", () => {
  router.search = "amount=1";
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  expect(screen.getAllByRole("radio").filter((radio) => (radio as HTMLInputElement).checked)).toEqual([]);
});
