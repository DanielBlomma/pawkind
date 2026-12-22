import { useTranslations } from "next-intl";
import Image from "next/image";
import type { Ref } from "react";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { PublicView } from "../lib/publicCampaign";
import { cardLabelMax } from "../lib/campaignLabels";
import { CardProgress } from "./discover/CardProgress";
import { CampaignLabels } from "./CampaignLabels";

interface Props {
  view: PublicView;
  locale: Locale;
  linkRef?: Ref<HTMLAnchorElement>;
}

/** One campaign card of Discover (artifact port). data-pk-mask: the API fields of the picture test. */
export function BrowseCard({ view: { campaign, animal, shelter, labels }, locale, linkRef }: Props) {
  const t = useTranslations();
  const meta = {
    cause: t(`Causes.${campaign.cause}`),
    species: t(`Species.${animal.species}`),
    location: t(`Locations.${shelter.location}`),
  };
  return (
    <li className="browse-card" data-campaign={campaign.id}>
      <div className="card-photo" data-pk-mask="card-photo">
        {/* A mock drawing of the species. It gives no information that the text does not give, so it is decorative. */}
        <Image className="browse-image" src={animal.image} alt="" width={160} height={90} unoptimized />
        <div className="card-labels">
          <p className="demo-label">{t("Browse.demoLabel")}</p>
          <CampaignLabels labels={labels} max={cardLabelMax} />
        </div>
      </div>
      <div className="card-body">
        <p className="card-meta" data-pk-mask="card-meta">
          {t("Browse.meta", meta)}
        </p>
        <h3 className="card-title" data-pk-mask="card-title">
          <Link href={`/campaigns/${campaign.id}`} className="browse-link" ref={linkRef} data-visit="click">
            {campaign.name[locale]}
          </Link>
        </h3>
        <p className="card-summary" data-pk-mask="card-summary">
          {campaign.purpose[locale]}
        </p>
        <CardProgress campaign={campaign} />
      </div>
    </li>
  );
}
