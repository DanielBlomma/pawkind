import { screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { milo, setUpAmountStep } from "./amountSetup";

// A unit test has no router of Next.js.
const router = vi.hoisted(() => ({ push: vi.fn(), search: "" }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(router.search),
}));

const { DonatePage } = await import("../../components/DonatePage");
setUpAmountStep(router);

test.each([
  ["en", "Donate to Milo", "Vaccines for Milo, by Paws Haven KL", "Simulated payment – no real money moves", "Simulated", "Back to the campaign"],
  ["ms", "Derma kepada Milo", "Vaksin untuk Milo, oleh Paws Haven KL", "Pembayaran simulasi – tiada wang sebenar berpindah", "Simulasi", "Kembali ke kempen"],
] as const)("in %s, the amount step names the campaign and the shelter, shows the notice and links back", (locale, title, recipient, notice, label, back) => {
  renderIn(locale, <DonatePage view={milo} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([title]);
  expect(screen.getByText(recipient)).toBeDefined();
  const status = screen.getByRole("status");
  expect(within(status).getByText(notice)).toBeDefined();
  expect(within(status).getByText(label)).toBeDefined();
  expect(screen.getByRole("link", { name: back }).getAttribute("href")).toBe(`/${locale}/campaigns/milo-vaccines`);
});
