import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { CampaignView } from "../lib/campaigns";

/** The start of the donation flow for one campaign. A later task adds the amount, the review and the receipt. */
export function DonatePage({ view: { campaign, animal } }: { view: CampaignView }) {
  const t = useTranslations("Campaign");
  const locale = useLocale() as Locale;
  return (
    <>
      <h1>{t("donateTitle", { animal: animal.name })}</h1>
      <p className="demo-label">{t("simulatedLabel")}</p>
      <p>{campaign.name[locale]}</p>
      <p>{t("donateText")}</p>
      <p>
        <Link href={`/campaigns/${campaign.id}`} className="pk-link campaign-text-link">
          {t("backToCampaign")}
        </Link>
      </p>
    </>
  );
}
