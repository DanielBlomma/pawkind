import { screen } from "@testing-library/react";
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
setUpAmountStep(router);

test("no amount is selected at the start, and the form has no recurring option, no card field and no account field", () => {
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  const radios = screen.getAllByRole("radio");
  expect(radios.map((radio) => radio.closest("label")?.textContent?.replace(/ /g, " "))).toEqual([
    "RM 20",
    "RM 50",
    "RM 100",
    "Another amount",
  ]);
  expect(radios.filter((radio) => (radio as HTMLInputElement).checked)).toEqual([]);
  expect(screen.queryAllByRole("checkbox")).toEqual([]);
  expect(screen.queryAllByRole("textbox")).toEqual([]);
  expect(document.querySelectorAll('input[type="password"], [autocomplete^="cc-"]')).toHaveLength(0);
});
