import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { DonateReceiptPage } from "../components/DonateReceiptPage";
import { findCampaignView } from "../lib/campaigns";
import { saveReceipt } from "../lib/receipts";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

const messages = { en, ms };
const milo = findCampaignView("milo-vaccines")!;
const reference = "SIM-AAAA-BBBB";

/** Sets or removes a property of navigator for one test. */
function setNavigator(name: "share" | "canShare" | "clipboard", value: unknown) {
  Object.defineProperty(navigator, name, { value, configurable: true, writable: true });
}

beforeEach(() => {
  sessionStorage.clear();
  saveReceipt(reference, { campaignId: "milo-vaccines", amount: 20 });
});
afterEach(() => {
  cleanup();
  for (const name of ["share", "canShare", "clipboard"] as const) setNavigator(name, undefined);
});

function renderReceipt(locale: "en" | "ms" = "en") {
  render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      <DonateReceiptPage view={milo} reference={reference} />
    </NextIntlClientProvider>,
  );
}

const campaignUrl = (locale: "en" | "ms") => `${window.location.origin}/${locale}/campaigns/milo-vaccines`;
const status = () => document.querySelector(".donate-share [role=status]")!;
const shareLinks = () => [...document.querySelectorAll<HTMLAnchorElement>(".donate-share a")];

/** No amount, no receipt reference and no personal data: the shared values have only the text and the campaign link. */
function expectNoPrivateData(value: string) {
  expect(value).not.toMatch(/SIM-|RM|\b20\b/);
}

const cases = [
  { locale: "en", share: "Share", copy: "Copy link", text: "Please support Vaccines for Milo on PawKind." },
  { locale: "ms", share: "Kongsi", copy: "Salin pautan", text: "Sila sokong Vaksin untuk Milo di PawKind." },
] as const;

test.each(cases)("in $locale, with the Web Share API, Share opens the share sheet with the text and the campaign link", async (c) => {
  const share = vi.fn().mockResolvedValue(undefined);
  setNavigator("share", share);
  setNavigator("canShare", () => true);
  renderReceipt(c.locale);
  expect(screen.queryByRole("button", { name: c.copy })).toBeNull();
  expect(shareLinks()).toEqual([]);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: c.share })));
  expect(share).toHaveBeenCalledWith({ text: c.text, url: campaignUrl(c.locale) });
  expectNoPrivateData(JSON.stringify(share.mock.calls));
});

test("when the donor closes the share sheet, the app shows no error and keeps Share", async () => {
  setNavigator("share", vi.fn().mockRejectedValue(new DOMException("Share canceled", "AbortError")));
  renderReceipt();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Share" })));
  expect(screen.getByRole("button", { name: "Share" })).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(document.querySelector(".donate-share")!.textContent).toBe("Ask your friends to support Vaccines for Milo.Share");
});

test("when the share sheet fails for another reason, the donor gets Copy link and the links", async () => {
  setNavigator("share", vi.fn().mockRejectedValue(new DOMException("No permission", "NotAllowedError")));
  renderReceipt();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Share" })));
  expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  expect(screen.getByRole("button", { name: "Copy link" })).toBeDefined();
  expect(shareLinks()).toHaveLength(3);
});

test("when canShare does not accept the data, the donor gets Copy link and the links", () => {
  setNavigator("share", vi.fn());
  setNavigator("canShare", () => false);
  renderReceipt();
  expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  expect(screen.getByRole("button", { name: "Copy link" })).toBeDefined();
  expect(shareLinks()).toHaveLength(3);
});

test.each(cases)("in $locale, without the Web Share API, the links share the text and the campaign link with no script", (c) => {
  renderReceipt(c.locale);
  const url = encodeURIComponent(campaignUrl(c.locale));
  const text = encodeURIComponent(c.text);
  const t = messages[c.locale].Donate;
  expect(shareLinks().map((a) => [a.textContent, a.getAttribute("href"), a.getAttribute("rel"), a.getAttribute("target")])).toEqual([
    [t.shareOnWhatsApp, `https://wa.me/?text=${encodeURIComponent(`${c.text} ${campaignUrl(c.locale)}`)}`, "noreferrer", null],
    [t.shareOnFacebook, `https://www.facebook.com/sharer/sharer.php?u=${url}`, "noreferrer", null],
    [t.shareOnX, `https://x.com/intent/post?text=${text}&url=${url}`, "noreferrer", null],
  ]);
  for (const a of shareLinks()) expectNoPrivateData(decodeURIComponent(a.href));
  expect(status().textContent).toBe("");
});

test.each(cases)("in $locale, Copy link copies the campaign link and the status says it", async (c) => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  setNavigator("clipboard", { writeText });
  renderReceipt(c.locale);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: c.copy })));
  expect(writeText).toHaveBeenCalledWith(campaignUrl(c.locale));
  expect(status().textContent).toBe(messages[c.locale].Donate.linkCopied);
});

test.each([
  ["the browser rejects the copy", { writeText: vi.fn().mockRejectedValue(new DOMException("Denied", "NotAllowedError")) }],
  ["the browser has no clipboard API", undefined],
])("when %s, the status shows the link so the donor can copy it by hand", async (_, clipboard) => {
  setNavigator("clipboard", clipboard);
  renderReceipt();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy link" })));
  expect(status().textContent).toBe(`Copy the link by hand: ${campaignUrl("en")}`);
});

test("after a share error, the same button becomes Copy link and keeps the focus", async () => {
  setNavigator("share", vi.fn().mockRejectedValue(new DOMException("No permission", "NotAllowedError")));
  renderReceipt();
  const button = screen.getByRole("button", { name: "Share" });
  button.focus();
  await act(async () => fireEvent.click(button));
  expect(screen.getByRole("button", { name: "Copy link" })).toBe(button);
  expect(document.activeElement).toBe(button);
});

test.each([
  ["the copy works", { writeText: vi.fn().mockResolvedValue(undefined) }, "Link copied."],
  ["the browser has no clipboard API", undefined, `Copy the link by hand: ${window.location.origin}/en/campaigns/milo-vaccines`],
])("when %s, a second Copy link clears the status and shows the result again", async (_, clipboard, result) => {
  setNavigator("clipboard", clipboard);
  renderReceipt();
  const copy = screen.getByRole("button", { name: "Copy link" });
  await act(async () => fireEvent.click(copy));
  expect(status().textContent).toBe(result);
  const texts: string[] = [];
  const observer = new MutationObserver(() => texts.push(status().textContent ?? ""));
  observer.observe(status(), { childList: true, subtree: true, characterData: true });
  await act(async () => fireEvent.click(copy));
  observer.disconnect();
  expect(texts.slice(texts.indexOf(""))).toEqual(["", result]);
  expect(status().textContent).toBe(result);
});
