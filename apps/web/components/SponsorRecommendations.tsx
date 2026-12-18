import { useTranslations } from "next-intl";
import { useId } from "react";

import type { Recommendation } from "../lib/sponsorRanking";
import { SponsorRecommendationCard } from "./SponsorRecommendationCard";

interface Props {
  items: Recommendation[];
  selected: string[];
  onToggle: (id: string, checked: boolean) => void;
  disabled: boolean;
}

/**
 * Up to 3 recommendations above the full list (B-31). They come from the shown list, so each one is also in the full list.
 * When no campaign matches a rule, the section tells how to get recommendations, and the full list stays.
 */
export function SponsorRecommendations({ items, selected, onToggle, disabled }: Props) {
  const t = useTranslations("Sponsors");
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="sponsor-recommended">
      <h2 id={headingId}>{t("recommendedTitle")}</h2>
      <p>{items.length > 0 ? t("recommendedIntro") : t("recommendedNone")}</p>
      {items.length > 0 ? (
        <ol className="browse-list sponsor-list">
          {items.map((item) => (
            <SponsorRecommendationCard
              key={item.view.campaign.id}
              item={item}
              checked={selected.includes(item.view.campaign.id)}
              onToggle={onToggle}
              disabled={disabled}
            />
          ))}
        </ol>
      ) : null}
    </section>
  );
}
