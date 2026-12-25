"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { emptyFacts, type FactsInput } from "../../lib/newCampaign";
import type { Edits } from "../draftEditor/useDraftText";
import { ErrorSummary } from "./ErrorSummary";
import { FactsStep } from "./FactsStep";
import { PhotoStep } from "./PhotoStep";
import { SuggestionStatus } from "./SuggestionStatus";
import { TextStep } from "./TextStep";
import { usePhoto } from "./usePhoto";
import { useSpeciesSuggestion } from "./useSpeciesSuggestion";
import { useSteps } from "./useSteps";

/** Screen 5: 1 photo, 2 facts, 3 text. The data is state of this page, so Back keeps it, also the files and the edits. */
export function NewCampaignForm() {
  const t = useTranslations("NewCampaign");
  const { heading, summary, step, errors, setErrors, showErrors, goTo } = useSteps();
  const [facts, setFacts] = useState<FactsInput>(emptyFacts);
  const [edits, setEdits] = useState<Edits>({});
  const suggestion = useSpeciesSuggestion(setFacts, setErrors);
  const photo = usePhoto(setErrors, suggestion.suggest);

  const steps = { errors, showErrors, goTo };
  const titles = [t("photoTitle"), t("factsTitle"), t("textTitle")];
  return (
    <div className="new-campaign">
      <ErrorSummary ref={summary} errors={errors} />
      <SuggestionStatus suggested={suggestion.suggested} />
      <h1 ref={heading} tabIndex={-1}>
        <span className="new-campaign-step">{t("stepCount", { step })}</span> {titles[step - 1]}
      </h1>
      {step === 1 ? <PhotoStep photo={photo} {...steps} /> : null}
      {step === 2 ? <FactsStep facts={facts} setFacts={setFacts} suggestion={suggestion} {...steps} /> : null}
      {step === 3 && photo.photo ? <TextStep photo={photo.photo} facts={facts} edits={edits} setEdits={setEdits} {...steps} /> : null}
    </div>
  );
}
