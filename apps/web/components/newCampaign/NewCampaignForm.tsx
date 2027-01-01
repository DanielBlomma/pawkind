import { useState } from "react";

import type { FactsInput } from "../../lib/newCampaign";
import { formStart, type BeforeReload } from "../../lib/pendingForm";
import { ErrorSummary } from "./ErrorSummary";
import { FactsStep } from "./FactsStep";
import { PhotoStep } from "./PhotoStep";
import { StepHeading } from "./StepHeading";
import { SuggestionStatus } from "./SuggestionStatus";
import { TextStep } from "./TextStep";
import { useBrowserDraft } from "./useBrowserDraft";
import { useCreateDraft } from "./useCreateDraft";
import { usePhoto } from "./usePhoto";
import { useSpeciesSuggestion } from "./useSpeciesSuggestion";
import { useSteps } from "./useSteps";

/**
 * Screen 5: 1 photo, 2 facts, 3 text. The data is state of this page, so Back keeps it.
 */
export function NewCampaignForm({ found, unsaved }: BeforeReload) {
  const first = formStart({ found, unsaved });
  const { heading, summary, step, errors, setErrors, showErrors, goTo } = useSteps(first.step);
  const [facts, setFacts] = useState<FactsInput>(first.facts);
  const { accept, ...browser } = useBrowserDraft(unsaved);
  const draft = useCreateDraft(found);
  const suggestion = useSpeciesSuggestion(setFacts, setErrors);
  const state = usePhoto(setErrors, draft.locked ? undefined : suggestion.suggest, first.photo);

  const steps = { errors, showErrors, goTo };
  const { photo } = state;
  return (
    <div className="new-campaign">
      <ErrorSummary ref={summary} errors={errors} />
      <SuggestionStatus suggested={suggestion.suggested} />
      <StepHeading ref={heading} step={step} />
      {step === 1 && <PhotoStep photo={state} {...steps} />}
      {step === 2 && photo && <FactsStep {...{ facts, setFacts, suggestion, photo, draft, accept }} {...steps} />}
      {step === 3 && photo && <TextStep photo={photo} facts={facts} {...browser} {...steps} />}
    </div>
  );
}
