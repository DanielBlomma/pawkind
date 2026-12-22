"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

import { Link } from "../i18n/navigation";
import type { CampaignView } from "../lib/campaigns";
import { findReceipt, readStoredReceipts } from "../lib/receipts";
import { noLogin, type ReceiptLogin } from "../lib/receiptRole";
import { ReceiptNext } from "./ReceiptNext";
import { ReceiptNotFound } from "./ReceiptNotFound";
import { ReceiptSummary } from "./ReceiptSummary";
import { SimulationNotice } from "./SimulationNotice";

// Only this tab writes the receipts, before it opens this page. So the page does not subscribe.
const subscribe = () => () => {};
// The server has no receipts. Until the browser reads the storage, the page shows nothing.
const notRead = () => undefined;

type Props = { view: CampaignView; reference: string; login?: ReceiptLogin };

/** Screen 4: the simulated receipt of one donation, the optional next steps and the donor account (B-119). */
export function DonateReceiptPage({ view, reference, login = noLogin }: Props) {
  const t = useTranslations("Donate");
  const stored = useSyncExternalStore(subscribe, readStoredReceipts, notRead);
  if (stored === undefined) return null;
  const receipt = findReceipt(stored, reference, view.campaign.id);
  const discoverLink = (
    <p>
      <Link href="/" className="pk-link campaign-text-link">
        {t("backToDiscover")}
      </Link>
    </p>
  );
  if (!receipt) return <ReceiptNotFound campaignId={view.campaign.id} discoverLink={discoverLink} />;

  return (
    <>
      <h1>{t("receiptTitle")}</h1>
      <SimulationNotice />
      <p>{t("receiptIntro")}</p>
      <ReceiptSummary receipt={receipt} view={view} />
      <ReceiptNext view={view} login={login} receipt={receipt} />
      {/* The campaign page shows the new raised amount from the API. */}
      <p>
        <Link href={`/campaigns/${view.campaign.id}`} className="pk-link campaign-text-link">
          {t("backToCampaign")}
        </Link>
      </p>
      {discoverLink}
    </>
  );
}
