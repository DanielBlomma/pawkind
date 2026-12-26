"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { StepView } from "../lib/campaignStep";
import type { Receipt } from "../lib/receipts";
import { noLogin, type ReceiptLogin } from "../lib/receiptRole";
import { originalLang } from "../lib/translationState";
import { ReceiptAccount } from "./donor/ReceiptAccount";
import { ReceiptFollow } from "./ReceiptFollow";
import { ShareCampaign } from "./ShareCampaign";

type Props = { view: StepView; login?: ReceiptLogin; receipt: Receipt };

/**
 * The optional next steps after a donation: Follow, Sponsor, Share and the donor account. One follow error: a failed
 * save of the sign-up or of the toggle shows until a save succeeds.
 */
export function ReceiptNext({ view: { campaign, animal }, login = noLogin, receipt }: Props) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  const [followFailed, setFollowFailed] = useState(false);
  const saved = (ok: boolean) => setFollowFailed(!ok);
  return (
    <div className="pk-card">
      <h2>{t("nextTitle")}</h2>
      <ul className="donate-next">
        <li>
          <ReceiptFollow campaignId={campaign.id} animal={animal} login={login} failed={followFailed} onSaved={saved} />
        </li>
        <li>
          <Link href={`/campaigns/${campaign.id}/sponsor`} className="pk-link campaign-text-link">
            {t("sponsor")}
          </Link>
          <p>{t("sponsorHint", { animal: animal.name })}</p>
        </li>
        <li>
          <ShareCampaign campaignId={campaign.id} campaignName={campaign.name[locale]} lang={originalLang(campaign, locale)} />
        </li>
      </ul>
      <ReceiptAccount role={login.role} receipt={receipt} animal={animal} onFollowSaved={saved} />
    </div>
  );
}
