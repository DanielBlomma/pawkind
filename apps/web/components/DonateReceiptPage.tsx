"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

import { Link } from "../i18n/navigation";
import type { CampaignView } from "../lib/campaigns";
import { findReceipt, readStoredReceipts } from "../lib/receipts";
import { ReceiptNext } from "./ReceiptNext";
import { ReceiptNotFound } from "./ReceiptNotFound";
import { ReceiptSummary } from "./ReceiptSummary";
import { SimulationNotice } from "./SimulationNotice";

// Only this tab writes the receipts, and it writes them before it opens this page. So the page does not subscribe to changes.
const subscribe = () => () => {};
// The server has no receipts. Until the browser reads the storage, the page shows no receipt and no error.
const notRead = () => undefined;

/** Screen 4: the simulated receipt of one confirmed donation, with the optional Follow, Sponsor and Share actions. */
export function DonateReceiptPage({ view, reference }: { view: CampaignView; reference: string }) {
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
      <ReceiptNext view={view} />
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
