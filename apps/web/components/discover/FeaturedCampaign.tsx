import { useLocale, useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import type { DetailView } from "../../lib/publicCampaign";
import { CampaignProgress } from "../CampaignProgress";
import { ExtraHelpLabel } from "../ExtraHelpLabel";
import { FeaturedPhotos } from "./FeaturedPhotos";
import { Shield } from "./icons";

/** Chapter 02 of Discover: one featured campaign of the API, with its story, latest update and progress. */
export function FeaturedCampaign({ view: { campaign, animal, shelter } }: { view: DetailView }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  return (
    <section className="pk-dark discover-section discover-featured">
      <div className="discover-inner discover-split">
        <div>
          <p className="chapter-label">{t("Discover.featuredChapter", { shelter: shelter.name })}</p>
          <h2 className="discover-title">{campaign.name[locale]}</h2>
          <ExtraHelpLabel show={campaign.needs_extra_help} />
          <p>{campaign.story[locale]}</p>
          <div className="discover-progress">
            <CampaignProgress campaign={campaign} />
          </div>
          <p className="discover-verified">
            <Shield />
            <span>{t("Discover.verifiedBy", { source: campaign.verification[locale] })}</span>
          </p>
          <Link
            href={`/campaigns/${campaign.id}/donate`}
            className="pk-button pk-button--primary discover-action"
            data-visit="click"
            data-campaign={campaign.id}
          >
            {t("Campaign.donate", { animal: animal.name })}
          </Link>
        </div>
        <FeaturedPhotos animal={animal.name} update={campaign.updates[0]} />
      </div>
    </section>
  );
}
