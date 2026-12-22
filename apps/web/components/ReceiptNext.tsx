import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { CampaignView } from "../lib/campaigns";
import type { Receipt } from "../lib/receipts";
import { AccountFollow } from "./AccountFollow";
import { ReceiptAccount } from "./donor/ReceiptAccount";
import { noLogin, type ReceiptLogin } from "../lib/receiptRole";
import { FollowButton } from "./FollowButton";
import { FollowUnknown } from "./FollowUnknown";
import { ShareCampaign } from "./ShareCampaign";

type Props = { view: CampaignView; login?: ReceiptLogin; receipt: Receipt };

/** The optional next steps after a donation: Follow (in the account of a donor), Sponsor, Share and the account. */
export function ReceiptNext({ view: { campaign, animal }, login = noLogin, receipt }: Props) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  return (
    <>
      <h2>{t("nextTitle")}</h2>
      <ul className="donate-next">
        <li>
          {login.role !== "donor" ? (
            <FollowButton animalId={animal.id} animal={animal.name} />
          ) : login.followed === null ? (
            <FollowUnknown />
          ) : (
            <AccountFollow campaignId={campaign.id} animal={animal.name} followed={login.followed} />
          )}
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
      <ReceiptAccount role={login.role} receipt={receipt} animal={animal} />
    </>
  );
}
