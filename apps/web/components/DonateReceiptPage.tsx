"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { CampaignView } from "../lib/campaigns";
import { formatDate } from "../lib/date";
import { formatMoney } from "../lib/money";
import { findReceipt, readStoredReceipts } from "../lib/receipts";
import { FollowButton } from "./FollowButton";
import { ShareCampaign } from "./ShareCampaign";
import { SimulationNotice } from "./SimulationNotice";

// Only this tab writes the receipts, and it writes them before it opens this page. So the page does not subscribe to changes.
const subscribe = () => () => {};
// The server has no receipts. Until the browser reads the storage, the page shows no receipt and no error.
const notRead = () => undefined;

/** Screen 4: the simulated receipt of one confirmed donation, with the optional Follow, Sponsor and Share actions. */
export function DonateReceiptPage({ view: { campaign, animal, shelter }, reference }: { view: CampaignView; reference: string }) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  const stored = useSyncExternalStore(subscribe, readStoredReceipts, notRead);
  if (stored === undefined) return null;
  const receipt = findReceipt(stored, reference, campaign.id);

  const discoverLink = (
    <p>
      <Link href="/" className="pk-link campaign-text-link">
        {t("backToDiscover")}
      </Link>
    </p>
  );

  if (!receipt) {
    return (
      <>
        <h1>{t("receiptNotFoundTitle")}</h1>
        <p>{t("receiptNotFoundText")}</p>
        <p>
          <Link href={`/campaigns/${campaign.id}`} className="pk-link campaign-text-link">
            {t("backToCampaign")}
          </Link>
        </p>
        {discoverLink}
      </>
    );
  }

  return (
    <>
      <h1>{t("receiptTitle")}</h1>
      <SimulationNotice />
      <p>{t("receiptIntro")}</p>
      <dl className="donate-summary">
        <div>
          <dt>{t("receiptReference")}</dt>
          <dd>{receipt.reference}</dd>
        </div>
        <div>
          <dt>{t("reviewAmount")}</dt>
          <dd>{formatMoney(receipt.amount, locale)}</dd>
        </div>
        <div>
          <dt>{t("reviewCampaign")}</dt>
          <dd>{campaign.name[locale]}</dd>
        </div>
        <div>
          <dt>{t("reviewShelter")}</dt>
          <dd>{shelter.name}</dd>
        </div>
        <div>
          <dt>{t("receiptDate")}</dt>
          <dd>
            <time dateTime={receipt.date}>{formatDate(receipt.date, locale)}</time>
          </dd>
        </div>
        <div>
          <dt>{t("receiptPayment")}</dt>
          <dd>{t("simulatedLabel")}</dd>
        </div>
      </dl>

      <h2>{t("nextTitle")}</h2>
      <ul className="donate-next">
        <li>
          <FollowButton animalId={animal.id} animal={animal.name} />
        </li>
        <li>
          <Link href={`/campaigns/${campaign.id}/sponsor`} className="pk-link campaign-text-link">
            {t("sponsor")}
          </Link>
          <p>{t("sponsorHint", { animal: animal.name })}</p>
        </li>
        <li>
          <ShareCampaign campaignId={campaign.id} campaignName={campaign.name[locale]} />
        </li>
      </ul>
      {discoverLink}
    </>
  );
}
