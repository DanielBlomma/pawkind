import { Button } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import { remainingNeed, type RankRule, type Recommendation } from "../lib/sponsorRanking";

interface Props {
  item: Recommendation;
  checked: boolean;
  onToggle: (id: string, checked: boolean) => void;
  disabled: boolean;
}

/** One recommendation: the campaign, the rules that selected it, and a button that selects it as the full list does. */
export function SponsorRecommendationCard({ item: { view, rules }, checked, onToggle, disabled }: Props) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const { campaign, animal, shelter } = view;
  const ruleText: Record<RankRule, string> = {
    cause: t("Sponsors.ruleCause", { cause: t(`Causes.${campaign.cause}`) }),
    verified: t("Sponsors.ruleVerified"),
    amount: t("Sponsors.ruleAmount", { amount: formatMoney(remainingNeed(view), locale) }),
  };
  return (
    <li className="pk-card browse-card sponsor-details">
      <div className="card-photo">
        <Image className="browse-image" src={animal.image} alt="" width={160} height={90} unoptimized />
      </div>
      <h3>{campaign.name[locale]}</h3>
      <p className="demo-label">{t("Browse.demoLabel")}</p>
      <p>{t("Browse.animalAt", { animal: animal.name, shelter: shelter.name, location: t(`Locations.${shelter.location}`) })}</p>
      <p>
        <strong>{t("Sponsors.whyTitle")}</strong>
      </p>
      <ul>
        {rules.map((rule) => (
          <li key={rule}>{ruleText[rule]}</li>
        ))}
      </ul>
      <Button variant="secondary" aria-pressed={checked} disabled={disabled} onClick={() => onToggle(campaign.id, !checked)}>
        {checked ? t("Sponsors.selectedButton") : t("Sponsors.select")}{" "}
        <span className="pk-visually-hidden">{campaign.name[locale]}</span>
      </Button>
    </li>
  );
}
