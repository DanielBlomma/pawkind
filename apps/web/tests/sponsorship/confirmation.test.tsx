import { screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { saveSponsorship } from "../../lib/sponsorship";
import { renderIn, text } from "./helpers";
import { resetEachTest } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { SponsorConfirmationPage } = await import("../../components/SponsorConfirmationPage");

resetEachTest();

test.each([
  {
    locale: "en",
    title: "Thank you for your sponsorship",
    label: "Simulated",
    rows: ["Reference", "SIM-AAAA-BBBB", "Date", "17 December 2026", "Payment", "Simulated", "Vaccines for Milo – Paws Haven KL", "RM 250", "A safe place for Lucky – Johor Furry Friends", "RM 250", "Total", "RM 500"],
  },
  {
    locale: "ms",
    title: "Terima kasih atas tajaan anda",
    label: "Simulasi",
    rows: ["Rujukan", "SIM-AAAA-BBBB", "Tarikh", "17 Disember 2026", "Pembayaran", "Simulasi", "Vaksin untuk Milo – Paws Haven KL", "RM 250", "Tempat selamat untuk Lucky – Johor Furry Friends", "RM 250", "Jumlah keseluruhan", "RM 500"],
  },
] as const)("in $locale, the confirmation shows Simulated and the part for each campaign", (c) => {
  saveSponsorship("SIM-AAAA-BBBB", { campaignIds: ["milo-vaccines", "lucky-rescue"], amount: 500 }, new Date(2026, 11, 17));
  renderIn(c.locale, <SponsorConfirmationPage reference="SIM-AAAA-BBBB" />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([c.title]);
  expect(within(document.querySelector<HTMLElement>(".donate-notice")!).getByText(c.label)).toBeDefined();
  expect([...document.querySelectorAll(".donate-summary dt, .donate-summary dd")].map(text)).toEqual(c.rows);
});
