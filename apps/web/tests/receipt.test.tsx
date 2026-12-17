import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { findCampaignView } from "../lib/campaigns";
import {
  confirmationReference,
  findReceipt,
  localDate,
  newReference,
  parseReceipts,
  readStoredReceipts,
  receiptsKey,
  saveReceipt,
} from "../lib/receipts";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

// The router of next-intl uses the router of Next.js, which a unit test does not have.
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
}));

const { ConfirmDonation } = await import("../components/ConfirmDonation");
const { DonateReceiptPage } = await import("../components/DonateReceiptPage");

beforeEach(() => {
  router.replace.mockClear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/en/campaigns/milo-vaccines/donate/review?amount=20");
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const messages = { en, ms };
const milo = findCampaignView("milo-vaccines")!;

function renderIn(locale: "en" | "ms", node: ReactNode) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {node}
    </NextIntlClientProvider>,
  );
}

/** Testing Library and the DOM give the no-break space of formatMoney as it is. */
const text = (element: Element) => element.textContent?.replace(/\u00a0/g, " ");

const storedReceipts = () => Object.values(parseReceipts(sessionStorage.getItem(receiptsKey)));

test("a reference has the prefix SIM and no 0, O, 1 or I", () => {
  for (let i = 0; i < 50; i++) expect(newReference()).toMatch(/^SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
});

test("localDate gives the date in the time zone of the browser as YYYY-MM-DD", () => {
  expect(localDate(new Date(2026, 11, 5, 23, 59))).toBe("2026-12-05");
});

test("saveReceipt keeps each receipt, and findReceipt finds it only for its campaign", () => {
  const first = saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 20 }, new Date(2026, 11, 16));
  const second = saveReceipt("SIM-CCCC-DDDD", { campaignId: "bella-leg-surgery", amount: 50 });
  const stored = readStoredReceipts();
  expect(findReceipt(stored, first.reference, "milo-vaccines")).toEqual({
    reference: first.reference,
    campaignId: "milo-vaccines",
    amount: 20,
    date: "2026-12-16",
  });
  expect(findReceipt(stored, second.reference, "bella-leg-surgery")?.amount).toBe(50);
  expect(findReceipt(stored, first.reference, "bella-leg-surgery")).toBeUndefined();
  expect(findReceipt(stored, "SIM-NONE-NONE", "milo-vaccines")).toBeUndefined();
  expect(findReceipt(stored, "toString", "milo-vaccines")).toBeUndefined();
});

test("saveReceipt with the reference of the same donation keeps no second receipt", () => {
  const first = saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 20 }, new Date(2026, 11, 16));
  expect(saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 20 }, new Date(2026, 11, 17))).toEqual(first);
  expect(storedReceipts()).toEqual([first]);
});

test("saveReceipt rejects a reference that belongs to another donation", () => {
  saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 20 });
  expect(() => saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 50 })).toThrow();
  expect(() => saveReceipt("SIM-AAAA-BBBB", { campaignId: "bella-leg-surgery", amount: 20 })).toThrow();
  expect(storedReceipts()).toHaveLength(1);
});

test("confirmationReference keeps a free or matching reference from the URL, and else starts a new one", () => {
  saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 20 });
  const stored = readStoredReceipts();
  const milo20 = { campaignId: "milo-vaccines", amount: 20 };
  expect(confirmationReference(stored, "SIM-AAAA-BBBB", milo20)).toBe("SIM-AAAA-BBBB");
  expect(confirmationReference(stored, "SIM-CCCC-DDDD", milo20)).toBe("SIM-CCCC-DDDD");
  for (const fromUrl of [null, "", "SIM-0000-1111", "toString", "SIM-AAAA-BBBB-X"]) {
    expect(confirmationReference(stored, fromUrl, milo20)).toMatch(/^SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
    expect(confirmationReference(stored, fromUrl, milo20)).not.toBe(fromUrl);
  }
  expect(confirmationReference(stored, "SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 50 })).not.toBe("SIM-AAAA-BBBB");
});

test.each([null, "", "not json", "[]", "42"])("stored text %j gives no receipts", (stored) => {
  expect(parseReceipts(stored)).toEqual({});
});

test("a double click on Confirm makes one receipt and opens its receipt page one time", () => {
  renderIn("en", <ConfirmDonation campaignId="milo-vaccines" amount={20} />);
  const button = screen.getByRole("button", { name: "Confirm simulated donation" });
  fireEvent.click(button);
  fireEvent.click(button);
  fireEvent.submit(button.closest("form")!);

  const receipts = storedReceipts();
  expect(receipts).toHaveLength(1);
  expect(receipts[0]).toMatchObject({ campaignId: "milo-vaccines", amount: 20 });
  expect(router.replace).toHaveBeenCalledTimes(1);
  expect(router.replace).toHaveBeenCalledWith(`/en/campaigns/milo-vaccines/donate/receipt?ref=${receipts[0].reference}`);
  expect(window.location.search).toBe(`?amount=20&ref=${receipts[0].reference}`);
  expect(button.textContent).toBe("Confirming…");
  expect(button.getAttribute("aria-disabled")).toBe("true");
});

test("after a reload of the review page, Confirm uses the reference in the URL and makes no second receipt", () => {
  const first = saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 20 });
  window.history.replaceState(null, "", "?amount=20&ref=SIM-AAAA-BBBB");
  renderIn("en", <ConfirmDonation campaignId="milo-vaccines" amount={20} />);
  fireEvent.click(screen.getByRole("button", { name: "Confirm simulated donation" }));
  expect(storedReceipts()).toEqual([first]);
  expect(router.replace).toHaveBeenCalledWith("/en/campaigns/milo-vaccines/donate/receipt?ref=SIM-AAAA-BBBB");
});

test("a reference in the URL from another donation is not used, and a new receipt starts", () => {
  saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 50 });
  window.history.replaceState(null, "", "?amount=20&ref=SIM-AAAA-BBBB");
  renderIn("en", <ConfirmDonation campaignId="milo-vaccines" amount={20} />);
  fireEvent.click(screen.getByRole("button", { name: "Confirm simulated donation" }));
  const created = storedReceipts().find((receipt) => receipt.reference !== "SIM-AAAA-BBBB");
  expect(created).toMatchObject({ campaignId: "milo-vaccines", amount: 20 });
  expect(window.location.search).toBe(`?amount=20&ref=${created!.reference}`);
});

test("when the browser does not allow the storage, an alert shows and a second try works", () => {
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  renderIn("ms", <ConfirmDonation campaignId="milo-vaccines" amount={20} />);
  const button = screen.getByRole("button", { name: "Sahkan derma simulasi" });
  fireEvent.click(button);
  expect(text(screen.getByRole("alert"))).toBe(ms.Donate.confirmError);
  expect(router.replace).not.toHaveBeenCalled();
  const reference = new URLSearchParams(window.location.search).get("ref");

  setItem.mockRestore();
  fireEvent.click(button);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(storedReceipts()).toEqual([expect.objectContaining({ reference })]);
  expect(router.replace).toHaveBeenCalledTimes(1);
});

test.each([
  {
    locale: "en",
    title: "Thank you for your donation",
    label: "Simulated",
    intro: "This is your simulated receipt. No real money moved, and this is not a tax receipt.",
    rows: ["Receipt reference", "REF", "Amount", "RM 20", "Campaign", "Vaccines for Milo", "Shelter", "Paws Haven KL", "Date", "16 December 2026", "Payment", "Simulated"],
    follow: "Follow this animal",
    sponsor: "Sponsor",
    copy: "Copy link",
    leave: "Back to Discover",
  },
  {
    locale: "ms",
    title: "Terima kasih atas derma anda",
    label: "Simulasi",
    intro: "Ini resit simulasi anda. Tiada wang sebenar berpindah, dan ini bukan resit cukai.",
    rows: ["Rujukan resit", "REF", "Jumlah", "RM 20", "Kempen", "Vaksin untuk Milo", "Pusat perlindungan", "Paws Haven KL", "Tarikh", "16 Disember 2026", "Pembayaran", "Simulasi"],
    follow: "Ikuti haiwan ini",
    sponsor: "Taja",
    copy: "Salin pautan",
    leave: "Kembali ke Teroka",
  },
] as const)("in $locale, the receipt shows the reference, the amount, the campaign, the date and Simulated as text", (c) => {
  const { reference } = saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 20 }, new Date(2026, 11, 16));
  renderIn(c.locale, <DonateReceiptPage view={milo} reference={reference} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([c.title]);
  expect(within(document.querySelector<HTMLElement>(".donate-notice")!).getByText(c.label)).toBeDefined();
  expect(screen.getByText(c.intro)).toBeDefined();
  const cells = [...document.querySelectorAll(".donate-summary dt, .donate-summary dd")].map(text);
  expect(cells).toEqual(c.rows.map((cell) => (cell === "REF" ? reference : cell)));
  const follow = screen.getByRole("button", { name: c.follow });
  expect(follow.getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("link", { name: c.sponsor }).getAttribute("href")).toBe(`/${c.locale}/campaigns/milo-vaccines/sponsor`);
  expect(screen.getByRole("link", { name: c.leave }).getAttribute("href")).toBe(`/${c.locale}`);
  // jsdom has no Web Share API, so Share gives Copy link.
  expect(screen.getAllByRole("button")).toEqual([follow, screen.getByRole("button", { name: c.copy })]);
  expect(localStorage.getItem("pawkind-follows")).toBeNull();
});

test("a second render of the receipt (a reload) makes no new receipt", () => {
  const { reference } = saveReceipt("SIM-AAAA-BBBB", { campaignId: "milo-vaccines", amount: 20 });
  renderIn("en", <DonateReceiptPage view={milo} reference={reference} />);
  cleanup();
  renderIn("en", <DonateReceiptPage view={milo} reference={reference} />);
  expect(screen.getByText(reference)).toBeDefined();
  expect(storedReceipts()).toHaveLength(1);
});

test.each([
  ["an unknown reference", "SIM-NONE-NONE"],
  ["no reference", ""],
])("%s shows that the receipt is not found, with links to the campaign and to Discover", async (_, reference) => {
  saveReceipt("SIM-AAAA-BBBB", { campaignId: "bella-leg-surgery", amount: 20 });
  await act(async () => {
    renderIn("en", <DonateReceiptPage view={milo} reference={reference} />);
  });
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["We cannot find this receipt"]);
  expect(screen.getByRole("link", { name: "Back to the campaign" }).getAttribute("href")).toBe("/en/campaigns/milo-vaccines");
  expect(screen.getByRole("link", { name: "Back to Discover" }).getAttribute("href")).toBe("/en");
  expect(document.querySelector(".donate-summary")).toBeNull();
});
