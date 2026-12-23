import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { DetailView } from "../lib/publicCampaign";
import { originalLang } from "../lib/translationState";
import { CampaignProgress } from "./CampaignProgress";
import { CampaignLabels } from "./CampaignLabels";

/** The top of the campaign page: the name, then a card with the image, the labels, the progress and the donate button. */
export function CampaignHero({ view: { campaign, animal, shelter, labels } }: { view: DetailView }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const location = t(`Locations.${shelter.location}`);
  return (
    <>
      <h1 lang={originalLang(campaign, locale)}>{campaign.name[locale]}</h1>
      {/* B-71: the labels are directly under the name. The image is in the photo area of a Discover card. */}
      <CampaignLabels labels={labels} />
      <p className="demo-label">{t("Campaign.demoLabel")}</p>
      <div className="pk-card">
        <div className="card-photo">
          <Image
            className="campaign-image"
            src={animal.image}
            alt={t("Campaign.imageAlt", { species: animal.species, animal: animal.name })}
            width={640}
            height={360}
            unoptimized
            priority
          />
        </div>
        <p>{t("Browse.animalAt", { animal: animal.name, shelter: shelter.name, location })}</p>
        <div className="campaign-progress">
          <CampaignProgress campaign={campaign} />
        </div>
        <Link
          href={`/campaigns/${campaign.id}/donate`}
          className="pk-button pk-button--primary campaign-donate"
          data-visit="click"
          data-campaign={campaign.id}
        >
          {t("Campaign.donate", { animal: animal.name })}
        </Link>
      </div>
    </>
  );
}
