import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { DetailView } from "../lib/publicCampaign";
import { CampaignProgress } from "./CampaignProgress";
import { CampaignLabels } from "./CampaignLabels";

/** The top of the campaign page: the name and the labels, then a card with the image, the progress and the donate button. */
export function CampaignHero({ view: { campaign, animal, shelter, labels } }: { view: DetailView }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const location = t(`Locations.${shelter.location}`);
  return (
    <>
      <h1>{campaign.name[locale]}</h1>
      <div className="card-labels">
        <CampaignLabels labels={labels} />
        <p className="demo-label">{t("Campaign.demoLabel")}</p>
      </div>
      <div className="pk-card">
        <Image
          className="campaign-image"
          src={animal.image}
          alt={t("Campaign.imageAlt", { species: animal.species, animal: animal.name })}
          width={640}
          height={360}
          unoptimized
          priority
        />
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
