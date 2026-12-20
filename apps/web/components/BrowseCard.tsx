import { useTranslations } from "next-intl";
import Image from "next/image";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { PublicView } from "../lib/publicCampaign";
import { CampaignProgress } from "./CampaignProgress";
import { ExtraHelpLabel } from "./ExtraHelpLabel";

/** One campaign of the browse list. */
export function BrowseCard({ view: { campaign, animal, shelter }, locale }: { view: PublicView; locale: Locale }) {
  const t = useTranslations();
  return (
    <li className="pk-card browse-card">
      {/* A mock drawing of the species. It gives no information that the text does not give, so it is decorative. */}
      <Image className="browse-image" src={animal.image} alt="" width={160} height={90} unoptimized />
      <h2 className="browse-name">
        <Link
          href={`/campaigns/${campaign.id}`}
          className="pk-link browse-link"
          data-visit="click"
          data-campaign={campaign.id}
        >
          {campaign.name[locale]}
        </Link>
      </h2>
      <ExtraHelpLabel show={campaign.needs_extra_help} />
      <p className="demo-label">{t("Browse.demoLabel")}</p>
      <p>
        {t("Browse.animalAt", {
          animal: animal.name,
          shelter: shelter.name,
          location: t(`Locations.${shelter.location}`),
        })}
      </p>
      <p>{t("Browse.facts", { cause: t(`Causes.${campaign.cause}`), species: t(`Species.${animal.species}`) })}</p>
      <p>{campaign.purpose[locale]}</p>
      <CampaignProgress campaign={campaign} />
    </li>
  );
}
