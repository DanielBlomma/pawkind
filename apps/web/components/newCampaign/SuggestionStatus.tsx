import { useTranslations } from "next-intl";

import type { NewCampaignSpecies } from "../../lib/campaignSpecies";

/**
 * The polite live region of the B-144 suggestion. It is always in the form, so that a screen reader hears the
 * suggestion in each step: one time for each photo, and only while the selected type is the suggestion.
 */
export function SuggestionStatus({ suggested }: { suggested: NewCampaignSpecies | null }) {
  const t = useTranslations("NewCampaign");
  return (
    <p aria-live="polite" className="pk-visually-hidden">
      {suggested ? t("speciesSuggestedAnnounce", { species: t(`species.${suggested}`) }) : ""}
    </p>
  );
}
