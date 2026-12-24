"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { emptyFacts, type FactsInput } from "../../lib/newCampaign";
import { ErrorSummary } from "./ErrorSummary";
import { FactsStep } from "./FactsStep";
import { PhotoStep } from "./PhotoStep";
import { ReviewStep } from "./ReviewStep";
import { usePhoto } from "./usePhoto";
import { useSpeciesSuggestion } from "./useSpeciesSuggestion";
import { useSteps } from "./useSteps";

/** Screen 5: 1 photo, 2 facts, 3 review. The data is state of this page, so Back keeps it, also the files. */
export function NewCampaignForm() {
  const t = useTranslations("NewCampaign");
  const { heading, summary, step, errors, setErrors, showErrors, goTo } = useSteps();
  const [facts, setFacts] = useState<FactsInput>(emptyFacts);
  const suggestion = useSpeciesSuggestion(setFacts);
  const photo = usePhoto(setErrors, suggestion.suggest);

  const steps = { errors, showErrors, goTo };
  const titles = [t("photoTitle"), t("factsTitle"), t("reviewTitle")];
  return (
    <div className="new-campaign">
      <ErrorSummary ref={summary} errors={errors} />
      {/* Always in the page, so that a screen reader hears the suggestion in each step (B-144). */}
      <p aria-live="polite" className="pk-visually-hidden">
        {suggestion.announcement}
      </p>
      <h1 ref={heading} tabIndex={-1}>
        <span className="new-campaign-step">{t("stepCount", { step })}</span> {titles[step - 1]}
      </h1>
      {step === 1 ? <PhotoStep photo={photo} {...steps} /> : null}
      {step === 2 ? <FactsStep facts={facts} setFacts={setFacts} suggestion={suggestion} {...steps} /> : null}
      {step === 3 && photo.photo ? <ReviewStep photo={photo.photo} facts={facts} goTo={goTo} /> : null}
    </div>
  );
}
