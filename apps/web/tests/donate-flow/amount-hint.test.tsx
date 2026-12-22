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
  ["en", "From RM 5 to RM 10,000, for example 25 or 25.50"],
  ["ms", "Dari RM 5 hingga RM 10,000, contohnya 25 atau 25.50"],
] as const)("in %s, the hint of the amount field gives the limits", (locale, hint) => {
  renderIn(locale, <DonationAmountForm campaignId="milo-vaccines" />);
  fireEvent.click(screen.getAllByRole("radio")[3]);
  const field = screen.getByRole("textbox");
  const hintNode = [...document.querySelectorAll(".pk-hint")].find((node) => text(node) === hint);
  expect(hintNode).toBeDefined();
  expect(field.getAttribute("aria-describedby")).toContain(hintNode!.id);
});
