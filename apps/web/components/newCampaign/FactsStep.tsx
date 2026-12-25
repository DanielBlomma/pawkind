import { Button } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { EvidenceField } from "./EvidenceField";
import { FactField } from "./FactField";
import { SpeciesField } from "./SpeciesField";
import type { FactsProps, StepProps } from "./types";
import { useFactErrors, useTargetLimits } from "./useFactErrors";
import type { SuggestionState } from "./useSpeciesSuggestion";

type Props = StepProps & FactsProps & { suggestion: SuggestionState };

/** Step 2: the verified facts. The age is optional. */
export function FactsStep({ facts, setFacts, errors, showErrors, goTo, suggestion }: Props) {
  const t = useTranslations("NewCampaign");
  const limits = useTargetLimits();
  const factErrors = useFactErrors();
  const fields = { facts, setFacts, errors };
  // The API keeps the page language as the language of the text (B-124).
  const freeText = { spellCheck: true, lang: useLocale() };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = factErrors(facts);
    if (Object.keys(next).length === 0) goTo(3);
    else showErrors(next);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="pk-card">
      <FactField name="animalName" {...fields} />
      <SpeciesField {...fields} suggestion={suggestion} />
      <FactField name="age" hint={t("ageHint")} {...fields} {...freeText} />
      <FactField name="careNeed" hint={t("careNeedHint")} {...fields} {...freeText} />
      <FactField name="target" hint={t("targetHint", limits)} inputMode="decimal" className="new-campaign-target" {...fields} />
      <EvidenceField {...fields} />
      <div className="new-campaign-actions">
        <Button type="submit">{t("continue")}</Button>
        <Button variant="secondary" onClick={() => goTo(1)}>
          {t("back")}
        </Button>
      </div>
    </form>
  );
}
