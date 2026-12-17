import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { campaigns } from "../lib/campaigns";
import { parseAmount } from "../lib/donation";
import {
  findSponsorship,
  parseCampaignIds,
  parseSponsorships,
  readStoredSponsorships,
  saveSponsorship,
  splitAmount,
  sponsorOpportunities,
  sponsorshipLimits,
  sponsorshipReference,
  sponsorshipsKey,
} from "../lib/sponsorship";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

// The router of next-intl uses the router of Next.js, which a unit test does not have.
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), search: "" }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(router.search),
}));

const { SponsorDiscoveryPage } = await import("../components/SponsorDiscoveryPage");
const { SponsorReviewPage } = await import("../components/SponsorReviewPage");
const { ConfirmSponsorship } = await import("../components/ConfirmSponsorship");
const { SponsorConfirmationPage } = await import("../components/SponsorConfirmationPage");

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  router.search = "";
  sessionStorage.clear();
  window.history.replaceState(null, "", "/en/sponsors");
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const messages = { en, ms };

function renderIn(locale: "en" | "ms", node: ReactNode) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {node}
    </NextIntlClientProvider>,
  );
}

/** Testing Library and the DOM give the no-break space of formatMoney as it is. */
const text = (element: Element) => element.textContent?.replace(/ /g, " ");
const storedSponsorships = () => Object.values(parseSponsorships(sessionStorage.getItem(sponsorshipsKey)));
const cents = (values: number[]) => values.reduce((sum, value) => sum + Math.round(value * 100), 0);

test("splitAmount gives equal parts in sen, and the first parts get the rest", () => {
  expect(splitAmount(100, 3)).toEqual([33.34, 33.33, 33.33]);
  expect(splitAmount(500, 2)).toEqual([250, 250]);
  expect(splitAmount(100, 1)).toEqual([100]);
  expect(splitAmount(100.01, 2)).toEqual([50.01, 50]);
});

test("the sum of the parts is equal to the amount for each count of campaigns", () => {
  for (const amount of [100, 100.01, 333.33, 1000, 1234.56, 49999.99, 50000]) {
    for (let count = 1; count <= sponsorOpportunities.length; count++) {
      const parts = splitAmount(amount, count);
      expect(parts).toHaveLength(count);
      expect(cents(parts)).toBe(Math.round(amount * 100));
      expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(0.01 + 1e-9);
    }
  }
});

test("a sponsorship is RM 100 to RM 50,000", () => {
  expect(sponsorshipLimits).toEqual({ min: 100, max: 50_000 });
  expect(parseAmount("99.99", sponsorshipLimits)).toEqual({ error: "min" });
  expect(parseAmount("100", sponsorshipLimits)).toEqual({ amount: 100 });
  expect(parseAmount("50,000", sponsorshipLimits)).toEqual({ amount: 50000 });
  expect(parseAmount("50000.01", sponsorshipLimits)).toEqual({ error: "max" });
  // The donation limits did not change.
  expect(parseAmount("5")).toEqual({ amount: 5 });
});

test("the opportunities are the public campaigns that still need money, and a fully funded campaign does not show", () => {
  const ids = sponsorOpportunities.map(({ campaign }) => campaign.id);
  expect(ids).toEqual(campaigns.filter((campaign) => campaign.raised < campaign.target).map((campaign) => campaign.id));
  expect(ids).not.toContain("coco-food");
  expect(ids.length).toBeGreaterThan(1);
});

test("parseCampaignIds keeps known opportunities in the fixture sequence, without repeats", () => {
  expect(parseCampaignIds("lucky-rescue,milo-vaccines,lucky-rescue,nope,coco-food,")).toEqual(["milo-vaccines", "lucky-rescue"]);
  expect(parseCampaignIds(undefined)).toEqual([]);
  expect(parseCampaignIds("toString")).toEqual([]);
});

test("saveSponsorship keeps the parts, and the same choice with the same reference keeps no second sponsorship", () => {
  const choice = { campaignIds: ["milo-vaccines", "bella-leg-surgery", "lucky-rescue"], amount: 100 };
  const first = saveSponsorship("SIM-AAAA-BBBB", choice, new Date(2026, 11, 17));
  expect(first).toEqual({
    reference: "SIM-AAAA-BBBB",
    amount: 100,
    date: "2026-12-17",
    parts: [
      { campaignId: "milo-vaccines", amount: 33.34 },
      { campaignId: "bella-leg-surgery", amount: 33.33 },
      { campaignId: "lucky-rescue", amount: 33.33 },
    ],
  });
  expect(saveSponsorship("SIM-AAAA-BBBB", choice)).toEqual(first);
  expect(() => saveSponsorship("SIM-AAAA-BBBB", { ...choice, amount: 200 })).toThrow();
  expect(() => saveSponsorship("SIM-AAAA-BBBB", { ...choice, campaignIds: ["milo-vaccines"] })).toThrow();
  expect(storedSponsorships()).toEqual([first]);
  expect(findSponsorship(readStoredSponsorships(), "SIM-AAAA-BBBB")).toEqual(first);
  expect(findSponsorship(readStoredSponsorships(), "toString")).toBeUndefined();
});

test("sponsorshipReference keeps a free or matching reference from the URL, and else starts a new one", () => {
  const choice = { campaignIds: ["milo-vaccines"], amount: 500 };
  saveSponsorship("SIM-AAAA-BBBB", choice);
  const stored = readStoredSponsorships();
  expect(sponsorshipReference(stored, "SIM-AAAA-BBBB", choice)).toBe("SIM-AAAA-BBBB");
  expect(sponsorshipReference(stored, "SIM-CCCC-DDDD", choice)).toBe("SIM-CCCC-DDDD");
  expect(sponsorshipReference(stored, "SIM-AAAA-BBBB", { ...choice, amount: 600 })).not.toBe("SIM-AAAA-BBBB");
  expect(sponsorshipReference(stored, null, choice)).toMatch(/^SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
});

test.each([null, "", "not json", "[]", "42"])("stored text %j gives no sponsorships", (stored) => {
  expect(parseSponsorships(stored)).toEqual({});
});

const checkboxes = () => screen.getAllByRole("checkbox") as HTMLInputElement[];

test("the category filter shows only campaigns of that type of help, and the selection stays when the filter changes", () => {
  renderIn("en", <SponsorDiscoveryPage />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([en.Sponsors.title]);
  expect(checkboxes()).toHaveLength(sponsorOpportunities.length);

  fireEvent.click(screen.getByRole("checkbox", { name: "Sterilisation for Max" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Type of help" }), { target: { value: "medical" } });
  expect(checkboxes().map((box) => box.value)).toEqual(["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"]);
  expect(text(screen.getByText("3 campaigns found"))).toBe("3 campaigns found");
  expect(screen.getByText("3 campaigns found").getAttribute("role")).toBe("status");
  expect(screen.getByText("Why it shows: Medical care, and it still needs RM 380")).toBeDefined();

  fireEvent.click(screen.getByRole("checkbox", { name: "Vaccines for Milo" }));
  expect(screen.getByText("2 campaigns selected")).toBeDefined();
  fireEvent.change(screen.getByRole("textbox", { name: "Amount in RM" }), { target: { value: "500" } });
  fireEvent.click(screen.getByRole("button", { name: en.Donate.continue }));
  expect(router.push).toHaveBeenCalledWith("/en/sponsors/review?campaigns=milo-vaccines,max-sterilisation&amount=500");
  expect(window.location.search).toBe("?campaigns=milo-vaccines,max-sterilisation&amount=500");
});

test("one selected campaign is a valid choice", () => {
  renderIn("en", <SponsorDiscoveryPage />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Leg surgery for Bella" }));
  expect(screen.getByText("1 campaign selected")).toBeDefined();
  fireEvent.change(screen.getByRole("textbox", { name: "Amount in RM" }), { target: { value: "RM 1,000" } });
  fireEvent.click(screen.getByRole("button", { name: en.Donate.continue }));
  expect(router.push).toHaveBeenCalledWith("/en/sponsors/review?campaigns=bella-leg-surgery&amount=1000");
});

test("without a campaign, an error shows in the fieldset and the focus goes to the first checkbox", () => {
  renderIn("ms", <SponsorDiscoveryPage />);
  fireEvent.change(screen.getByRole("textbox", { name: "Jumlah dalam RM" }), { target: { value: "500" } });
  fireEvent.click(screen.getByRole("button", { name: ms.Donate.continue }));
  expect(text(screen.getByRole("alert"))).toBe(ms.Sponsors.errorChoose);
  expect(document.activeElement).toBe(checkboxes()[0]);
  expect(router.push).not.toHaveBeenCalled();
});

test.each([
  ["", "Enter the amount in RM"],
  ["99", "The amount is too small. Enter an amount from RM 100 to RM 50,000"],
  ["50001", "The amount is too large. Enter an amount from RM 100 to RM 50,000"],
  ["abc", "Enter the amount as a number, for example 25 or 25.50"],
])("the amount %j shows its error at the field and gets the focus", (value, error) => {
  renderIn("en", <SponsorDiscoveryPage />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Vaccines for Milo" }));
  const field = screen.getByRole("textbox", { name: "Amount in RM" });
  fireEvent.change(field, { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: en.Donate.continue }));
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByText(error)).toBeDefined();
  expect(document.activeElement).toBe(field);
  expect(router.push).not.toHaveBeenCalled();
});

test("the hint of the amount gives the limits in en and ms", () => {
  renderIn("ms", <SponsorDiscoveryPage />);
  expect(screen.getByText("Dari RM 100 hingga RM 50,000, contohnya 500")).toBeDefined();
});

test("the page reads the selection and the amount from the URL, so Change and Back keep them", () => {
  router.search = "?campaigns=lucky-rescue,milo-vaccines&amount=500";
  renderIn("en", <SponsorDiscoveryPage />);
  expect(checkboxes().filter((box) => box.checked).map((box) => box.value)).toEqual(["milo-vaccines", "lucky-rescue"]);
  expect((screen.getByRole("textbox", { name: "Amount in RM" }) as HTMLInputElement).value).toBe("500");
});

test("the review page shows Simulated, the part for each campaign and the total", () => {
  renderIn("en", <SponsorReviewPage choice={{ campaignIds: ["milo-vaccines", "bella-leg-surgery", "lucky-rescue"], amount: 100 }} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Check your sponsorship"]);
  expect(within(document.querySelector<HTMLElement>(".donate-notice")!).getByText("Simulated")).toBeDefined();
  const cells = [...document.querySelectorAll(".donate-summary dt, .donate-summary dd")].map(text);
  expect(cells).toEqual([
    "Vaccines for Milo – Paws Haven KL",
    "RM 33.34",
    "Leg surgery for Bella – Selangor Stray Care",
    "RM 33.33",
    "A safe place for Lucky – Johor Furry Friends",
    "RM 33.33",
    "Total",
    "RM 100",
  ]);
  const change = screen.getByRole("link", { name: "Change the sponsorship" });
  expect(change.getAttribute("href")).toBe("/en/sponsors?campaigns=milo-vaccines,bella-leg-surgery,lucky-rescue&amount=100");
});

test("a double click on Confirm keeps one sponsorship and opens its confirmation one time", () => {
  window.history.replaceState(null, "", "/en/sponsors/review?campaigns=milo-vaccines,lucky-rescue&amount=500");
  renderIn("en", <ConfirmSponsorship choice={{ campaignIds: ["milo-vaccines", "lucky-rescue"], amount: 500 }} />);
  const button = screen.getByRole("button", { name: "Confirm simulated sponsorship" });
  fireEvent.click(button);
  fireEvent.click(button);
  fireEvent.submit(button.closest("form")!);
  const stored = storedSponsorships();
  expect(stored).toHaveLength(1);
  expect(stored[0].parts).toEqual([
    { campaignId: "milo-vaccines", amount: 250 },
    { campaignId: "lucky-rescue", amount: 250 },
  ]);
  expect(router.replace).toHaveBeenCalledTimes(1);
  expect(router.replace).toHaveBeenCalledWith(`/en/sponsors/confirmation?ref=${stored[0].reference}`);
  expect(window.location.search).toBe(`?campaigns=milo-vaccines,lucky-rescue&amount=500&ref=${stored[0].reference}`);
});

test("after a reload of the review page, Confirm uses the reference in the URL and keeps no second sponsorship", () => {
  const choice = { campaignIds: ["milo-vaccines"], amount: 500 };
  const first = saveSponsorship("SIM-AAAA-BBBB", choice);
  window.history.replaceState(null, "", "/en/sponsors/review?campaigns=milo-vaccines&amount=500&ref=SIM-AAAA-BBBB");
  renderIn("en", <ConfirmSponsorship choice={choice} />);
  fireEvent.click(screen.getByRole("button", { name: "Confirm simulated sponsorship" }));
  expect(storedSponsorships()).toEqual([first]);
  expect(router.replace).toHaveBeenCalledWith("/en/sponsors/confirmation?ref=SIM-AAAA-BBBB");
});

test("when the browser does not allow the storage, an alert shows and a second try works", () => {
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  renderIn("ms", <ConfirmSponsorship choice={{ campaignIds: ["milo-vaccines"], amount: 500 }} />);
  const button = screen.getByRole("button", { name: "Sahkan tajaan simulasi" });
  fireEvent.click(button);
  expect(text(screen.getByRole("alert"))).toBe(ms.Sponsors.confirmError);
  expect(router.replace).not.toHaveBeenCalled();
  setItem.mockRestore();
  fireEvent.click(button);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(storedSponsorships()).toHaveLength(1);
});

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

test("an unknown reference shows that the sponsorship is not found", () => {
  renderIn("en", <SponsorConfirmationPage reference="SIM-NONE-NONE" />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([en.Sponsors.notFoundTitle]);
  expect(screen.getByRole("link", { name: en.Sponsors.newSponsorship }).getAttribute("href")).toBe("/en/sponsors");
});

test("a sponsorship does not change the public progress of a campaign", () => {
  const before = campaigns.map((campaign) => campaign.raised);
  saveSponsorship("SIM-AAAA-BBBB", { campaignIds: ["milo-vaccines"], amount: 50000 });
  expect(campaigns.map((campaign) => campaign.raised)).toEqual(before);
});
