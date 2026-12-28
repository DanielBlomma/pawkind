import { Checkbox } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import type { PublicView } from "../lib/publicCampaign";
import { originalLang } from "../lib/translationState";
import { CampaignProgress } from "./CampaignProgress";
import { CardPhoto } from "./CardPhoto";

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
  const lang = originalLang(campaign, locale);
  const detailsId = `sponsor-${campaign.id}`;
  return (
    <li className="pk-card browse-card">
      <CardPhoto image={animal.image} labelId={`${detailsId}-demo`} />
      <Checkbox
        name="campaigns"
        value={campaign.id}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onToggle(campaign.id, event.target.checked)}
        label={<strong lang={lang}>{campaign.name[locale]}</strong>}
        aria-describedby={`${detailsId}-demo ${detailsId}`}
        className="sponsor-choice"
      />
      <div id={detailsId} className="sponsor-details">
        <p>{t("Browse.animalAt", { animal: animal.name, shelter: shelter.name, location: t(`Locations.${shelter.location}`) })}</p>
        <p>
          {t("Sponsors.why", {
            cause: t(`Causes.${campaign.cause}`),
            amount: formatMoney(campaign.target - campaign.raised, locale),
          })}
        </p>
        <p lang={lang}>{campaign.purpose[locale]}</p>
        <CampaignProgress campaign={campaign} />
      </div>
    </li>
  );
}
