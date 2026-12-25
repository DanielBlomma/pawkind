import { useLocale, useTranslations } from "next-intl";

import { EvidenceField } from "./EvidenceField";
import { FactField } from "./FactField";
import { SpeciesField } from "./SpeciesField";
import type { FactsProps } from "./types";
import { useTargetLimits } from "./useFactErrors";
import type { SuggestionState } from "./useSpeciesSuggestion";

/** locked: the API can have the facts already, so they do not change (useCreateDraft). */
type Props = FactsProps & { suggestion: SuggestionState; locked: boolean };

/** The fields of step 2. The age is optional. */
export function FactFields({ suggestion, locked, ...fields }: Props) {
  const t = useTranslations("NewCampaign");
  const limits = useTargetLimits();
  // The API keeps the page language as the language of the text (B-124).
  const freeText = { spellCheck: true, lang: useLocale() };
  return (
    <fieldset disabled={locked} className="new-campaign-facts">
      <FactField name="animalName" {...fields} />
      <SpeciesField {...fields} suggestion={suggestion} />
      <FactField name="age" hint={t("ageHint")} {...fields} {...freeText} />
      <FactField name="careNeed" hint={t("careNeedHint")} {...fields} {...freeText} />
      <FactField name="target" hint={t("targetHint", limits)} inputMode="decimal" className="new-campaign-target" {...fields} />
      <EvidenceField {...fields} />
    </fieldset>
  );
}
