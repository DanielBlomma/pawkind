import { useLocale, useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { EvidenceField } from "./EvidenceField";
import { FactField } from "./FactField";
import { FactsActions } from "./FactsActions";
import { SpeciesField } from "./SpeciesField";
import type { FactsProps, StepProps } from "./types";
import type { CreateDraft } from "./useCreateDraft";
import { useFactErrors, useTargetLimits } from "./useFactErrors";
import type { SuggestionState } from "./useSpeciesSuggestion";

type Props = StepProps & FactsProps & { suggestion: SuggestionState; draft: CreateDraft };

/** Step 2: the verified facts. The age is optional. For an own shelter in the API, Continue makes the draft (useCreateDraft). */
export function FactsStep({ facts, setFacts, errors, showErrors, goTo, suggestion, draft }: Props) {
  const t = useTranslations("NewCampaign");
  const limits = useTargetLimits();
  const factErrors = useFactErrors();
  const fields = { facts, setFacts, errors };
  // The API keeps the page language as the language of the text (B-124).
  const freeText = { spellCheck: true, lang: useLocale() };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = factErrors(facts);
    if (Object.keys(next).length > 0) return showErrors(next);
    if (draft.create) draft.create();
    else goTo(3);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="pk-card">
      <FactField name="animalName" {...fields} />
      <SpeciesField {...fields} suggestion={suggestion} />
      <FactField name="age" hint={t("ageHint")} {...fields} {...freeText} />
      <FactField name="careNeed" hint={t("careNeedHint")} {...fields} {...freeText} />
      <FactField name="target" hint={t("targetHint", limits)} inputMode="decimal" className="new-campaign-target" {...fields} />
      <EvidenceField {...fields} />
      <FactsActions draft={draft} onBack={() => goTo(1)} />
    </form>
  );
}
