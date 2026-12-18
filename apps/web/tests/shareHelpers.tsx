import { cleanup, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach } from "vitest";

import { DonateReceiptPage } from "../components/DonateReceiptPage";
import { findCampaignView } from "../lib/campaigns";
import { saveReceipt } from "../lib/saveReceipt";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

/** Share test helpers: a receipt of RM 20, and no share or clipboard API. */
export const messages = { en, ms };
const milo = findCampaignView("milo-vaccines")!;
const reference = "SIM-AAAA-BBBB";

export function setNavigator(name: "share" | "canShare" | "clipboard", value: unknown) {
  Object.defineProperty(navigator, name, { value, configurable: true, writable: true });
}

export function setUpReceipt() {
  beforeEach(() => {
    sessionStorage.clear();
    saveReceipt(reference, { campaignId: "milo-vaccines", amount: 20 });
  });
  afterEach(() => {
    cleanup();
    for (const name of ["share", "canShare", "clipboard"] as const) setNavigator(name, undefined);
  });
}

export function renderReceipt(locale: keyof typeof messages = "en") {
  render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      <DonateReceiptPage view={milo} reference={reference} />
    </NextIntlClientProvider>,
  );
}

export const campaignUrl = (locale: string) => `${window.location.origin}/${locale}/campaigns/milo-vaccines`;
export const status = () => document.querySelector(".donate-share [role=status]")!;
export const shareLinks = () => [...document.querySelectorAll<HTMLAnchorElement>(".donate-share a")];
