import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { CampaignView } from "../lib/campaigns";

/** The sponsor page of one animal. Monthly sponsorship is P1, so the page only explains it: no form, no amount, no payment. */
export function SponsorPage({ view: { campaign, animal } }: { view: CampaignView }) {
  const t = useTranslations("Sponsor");
  return (
    <>
      <h1>{t("title", { animal: animal.name })}</h1>
      <div className="pk-card">
        <p>{t("intro", { animal: animal.name })}</p>
        <p>{t("later")}</p>
      </div>
      <p>
        <Link href={`/campaigns/${campaign.id}`} className="pk-link campaign-text-link">
          {t("backToCampaign")}
        </Link>
      </p>
    </>
  );
}
