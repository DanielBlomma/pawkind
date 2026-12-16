import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { findCampaignView } from "../lib/campaigns";
import { parseAmount } from "../lib/donation";
import { formatMoney } from "../lib/money";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

// The router of next-intl uses the router of Next.js, which a unit test does not have.
const router = vi.hoisted(() => ({ push: vi.fn(), search: "" }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(router.search),
}));

const { DonatePage } = await import("../components/DonatePage");
const { DonateReviewPage } = await import("../components/DonateReviewPage");
const { DonationAmountForm } = await import("../components/DonationAmountForm");

const replaceState = vi.spyOn(window.history, "replaceState");

beforeEach(() => {
  router.push.mockClear();
  router.search = "";
  replaceState.mockClear();
});
afterEach(cleanup);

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
const text = (element: Element) => element.textContent?.replace(/ /g, " ");

test.each([
  ["20", { amount: 20 }],
  [" 25.5 ", { amount: 25.5 }],
  ["RM 25.50", { amount: 25.5 }],
  ["rm10", { amount: 10 }],
  ["5", { amount: 5 }],
  ["10000", { amount: 10000 }],
  ["", { error: "required" }],
  [undefined, { error: "required" }],
  ["abc", { error: "format" }],
  ["-20", { error: "format" }],
  ["20.555", { error: "format" }],
  ["1,000", { amount: 1000 }],
  ["RM 10,000.00", { amount: 10000 }],
  ["25,50", { error: "comma" }],
  ["1,0000", { error: "comma" }],
  ["10,000.001", { error: "format" }],
  ["20,000", { error: "max" }],
  ["1e3", { error: "format" }],
  ["4.99", { error: "min" }],
  ["0", { error: "min" }],
  ["10000.01", { error: "max" }],
] as const)("parseAmount(%j) gives %j", (input, result) => {
  expect(parseAmount(input)).toEqual(result);
});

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

test.each([
  ["", "Enter the amount in RM"],
  ["abc", "Enter the amount as a number, for example 25 or 25.50"],
  ["25,50", "Use a full stop for cents, for example 25.50"],
  ["4.99", "The amount is too small. Enter an amount from RM 5 to RM 10,000"],
  ["10000.01", "The amount is too large. Enter an amount from RM 5 to RM 10,000"],
])("another amount %j shows the alert %j on the field", (input, message) => {
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  fireEvent.click(screen.getByRole("radio", { name: "Another amount" }));
  const field = screen.getByRole("textbox", { name: "Amount in RM" });
  expect(field.getAttribute("inputmode")).toBe("decimal");
  fireEvent.change(field, { target: { value: input } });
  fireEvent.click(screen.getByRole("button", { name: "Continue to check" }));

  const alert = screen.getByRole("alert");
  expect(text(alert)).toBe(message);
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(field.getAttribute("aria-describedby")).toContain(alert.id);
  expect(document.activeElement).toBe(field);
  expect(router.push).not.toHaveBeenCalled();

  fireEvent.change(field, { target: { value: "25" } });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(field.getAttribute("aria-invalid")).toBeNull();
});

test("a valid other amount goes to the review page", () => {
  renderIn("en", <DonationAmountForm campaignId="milo-vaccines" />);
  fireEvent.click(screen.getByRole("radio", { name: "Another amount" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Amount in RM" }), { target: { value: "RM 25.50" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue to check" }));
  expect(replaceState).toHaveBeenCalledWith(null, "", "?amount=25.5");
  expect(router.push).toHaveBeenCalledWith("/en/campaigns/milo-vaccines/donate/review?amount=25.5");
});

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

test.each([
  {
    locale: "en",
    title: "Check your donation",
    notice: "Simulated payment – no real money moves",
    rows: ["Amount", "RM 25.50", "Change the amount", "Campaign", "Vaccines for Milo", "Shelter", "Paws Haven KL"],
    back: "Back to the amount",
    change: "Change the amount",
    confirm: "Confirm simulated donation",
  },
  {
    locale: "ms",
    title: "Semak derma anda",
    notice: "Pembayaran simulasi – tiada wang sebenar berpindah",
    rows: ["Jumlah", "RM 25.50", "Tukar jumlah", "Kempen", "Vaksin untuk Milo", "Pusat perlindungan", "Paws Haven KL"],
    back: "Kembali ke jumlah",
    change: "Tukar jumlah",
    confirm: "Sahkan derma simulasi",
  },
] as const)("in $locale, the review page shows the amount, the campaign and the shelter, links to the amount step, and has Confirm", (c) => {
  renderIn(c.locale, <DonateReviewPage view={milo} amount={25.5} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([c.title]);
  expect(within(screen.getByRole("status")).getByText(c.notice)).toBeDefined();
  const cells = [...document.querySelectorAll(".donate-summary dt, .donate-summary dd")].map(text);
  expect(cells).toEqual(c.rows);
  const amountStep = `/${c.locale}/campaigns/milo-vaccines/donate?amount=25.5`;
  expect(screen.getByRole("link", { name: c.back }).getAttribute("href")).toBe(amountStep);
  expect(screen.getByRole("link", { name: c.change }).getAttribute("href")).toBe(amountStep);
  expect(screen.queryAllByRole("textbox")).toEqual([]);
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([c.confirm]);
});
