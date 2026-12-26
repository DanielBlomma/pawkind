import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { DetailView } from "../lib/publicCampaign";
import { originalLang } from "../lib/translationState";
import { CampaignCard } from "./CampaignCard";
import { CampaignImage } from "./CampaignImage";
import { CampaignLabels } from "./CampaignLabels";

/** The top of the campaign page: the name, then a card with the image, the labels, the progress and the donate button. */
export function CampaignHero({ view }: { view: DetailView }) {
  const { campaign, animal, labels } = view;
  const t = useTranslations("Campaign");
  const locale = useLocale() as Locale;
  return (
    <>
      <h1 lang={originalLang(campaign, locale)}>{campaign.name[locale]}</h1>
      {/* B-71: the labels are directly under the name. The image is in the photo area of a Discover card. */}
      <CampaignLabels labels={labels} />
      <p className="demo-label">{t("demoLabel")}</p>
      <CampaignCard content={view} photo={<CampaignImage animal={animal} />}>
        <Link
          href={`/campaigns/${campaign.id}/donate`}
          className="pk-button pk-button--primary campaign-donate"
          data-visit="click"
          data-campaign={campaign.id}
        >
          {t("donate", { animal: animal.name })}
        </Link>
      </CampaignCard>
    </>
  );
}
