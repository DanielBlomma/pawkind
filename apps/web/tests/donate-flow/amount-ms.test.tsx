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

test("in ms, the errors are in Malay", () => {
  renderIn("ms", <DonationAmountForm campaignId="milo-vaccines" />);
  fireEvent.click(screen.getByRole("radio", { name: "Jumlah lain" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Jumlah dalam RM" }), { target: { value: "1" } });
  fireEvent.click(screen.getByRole("button", { name: "Teruskan untuk semak" }));
  expect(text(screen.getByRole("alert"))).toBe("Jumlah terlalu kecil. Masukkan jumlah dari RM 5 hingga RM 10,000");
  fireEvent.change(screen.getByRole("textbox", { name: "Jumlah dalam RM" }), { target: { value: "10000.01" } });
  fireEvent.click(screen.getByRole("button", { name: "Teruskan untuk semak" }));
  expect(text(screen.getByRole("alert"))).toBe("Jumlah terlalu besar. Masukkan jumlah dari RM 5 hingga RM 10,000");
  fireEvent.change(screen.getByRole("textbox", { name: "Jumlah dalam RM" }), { target: { value: "25,50" } });
  fireEvent.click(screen.getByRole("button", { name: "Teruskan untuk semak" }));
  expect(text(screen.getByRole("alert"))).toBe("Gunakan titik untuk sen, contohnya 25.50");
});
