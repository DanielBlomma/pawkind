"use client";

import { useState } from "react";

import { emptyFacts, type FactsInput } from "../../lib/newCampaign";
import { draftOf } from "../../lib/newCampaignDraft";
import type { Edits } from "../draftEditor/useDraftText";
import { ErrorSummary } from "./ErrorSummary";
import { FactsStep } from "./FactsStep";
import { PhotoStep } from "./PhotoStep";
import { StepHeading } from "./StepHeading";
import { SuggestionStatus } from "./SuggestionStatus";
import { TextStep } from "./TextStep";
import { useCreateDraft } from "./useCreateDraft";
import { usePhoto } from "./usePhoto";
import { useSpeciesSuggestion } from "./useSpeciesSuggestion";
import { useSteps } from "./useSteps";

/** Screen 5: 1 photo, 2 facts, 3 text. The data is state of this page, so Back keeps it, also the files and the edits. */
export function NewCampaignForm() {
  const { heading, summary, step, errors, setErrors, showErrors, goTo } = useSteps();
  const [facts, setFacts] = useState<FactsInput>(emptyFacts);
  const [edits, setEdits] = useState<Edits>({});
  // The one draft of this form in the browser: a return to step 2 changes its facts (B-180).
  const [id] = useState(() => crypto.randomUUID());
  const suggestion = useSpeciesSuggestion(setFacts, setErrors);
  const photo = usePhoto(setErrors, suggestion.suggest);
  const draft = useCreateDraft(photo.photo && draftOf(photo.photo, facts));

  const steps = { errors, showErrors, goTo };
  return (
    <div className="new-campaign">
      <ErrorSummary ref={summary} errors={errors} />
      <SuggestionStatus suggested={suggestion.suggested} />
      <StepHeading ref={heading} step={step} />
      {step === 1 ? <PhotoStep photo={photo} {...steps} /> : null}
      {step === 2 ? <FactsStep facts={facts} setFacts={setFacts} suggestion={suggestion} draft={draft} {...steps} /> : null}
      {step === 3 && photo.photo ? <TextStep id={id} photo={photo.photo} facts={facts} edits={edits} setEdits={setEdits} {...steps} /> : null}
    </div>
  );
}
