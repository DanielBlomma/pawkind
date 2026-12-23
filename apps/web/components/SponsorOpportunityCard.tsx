import { Checkbox } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import type { PublicView } from "../lib/publicCampaign";
import { CampaignProgress } from "./CampaignProgress";

interface Props {
  view: PublicView;
  checked: boolean;
  onToggle: (id: string, checked: boolean) => void;
  disabled: boolean;
}

/** One opportunity on the discovery page: a checkbox with the campaign name, and why the campaign shows. */
export function SponsorOpportunityCard({ view: { campaign, animal, shelter }, checked, onToggle, disabled }: Props) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const detailsId = `sponsor-${campaign.id}`;
  return (
    <li className="pk-card browse-card">
      {/* The demo drawing of the species in the photo area of a Discover card: decorative, because the text gives the animal (#2192). */}
      <div className="card-photo">
        <Image className="browse-image" src={animal.image} alt="" width={160} height={90} unoptimized />
      </div>
      <Checkbox
        name="campaigns"
        value={campaign.id}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onToggle(campaign.id, event.target.checked)}
        label={<strong>{campaign.name[locale]}</strong>}
        aria-describedby={detailsId}
        className="sponsor-choice"
      />
      <div id={detailsId} className="sponsor-details">
        <p className="demo-label">{t("Browse.demoLabel")}</p>
        <p>{t("Browse.animalAt", { animal: animal.name, shelter: shelter.name, location: t(`Locations.${shelter.location}`) })}</p>
        <p>
          {t("Sponsors.why", {
            cause: t(`Causes.${campaign.cause}`),
            amount: formatMoney(campaign.target - campaign.raised, locale),
          })}
        </p>
        <p>{campaign.purpose[locale]}</p>
        <CampaignProgress campaign={campaign} />
      </div>
    </li>
  );
}
