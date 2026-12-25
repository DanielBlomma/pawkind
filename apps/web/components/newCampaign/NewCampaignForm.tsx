import { useState } from "react";

import { emptyFacts, type FactsInput } from "../../lib/newCampaign";
import { factsOf, photoOf, type PendingDraft } from "../../lib/pendingDraft";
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
 * Screen 5: 1 photo, 2 facts, 3 text. The data is state of this page, so Back keeps it, also the files.
 * found: a create request with no sure answer before a reload. Step 2 opens with its facts.
 */
export function NewCampaignForm({ found = null }: { found?: PendingDraft | null }) {
  const { heading, summary, step, errors, setErrors, showErrors, goTo } = useSteps(found ? 2 : 1);
  const [facts, setFacts] = useState<FactsInput>(found ? factsOf(found.draft) : emptyFacts);
  const browser = useBrowserDraft();
  const draft = useCreateDraft(found);
  const suggestion = useSpeciesSuggestion(setFacts, setErrors);
  const state = usePhoto(setErrors, draft.locked ? undefined : suggestion.suggest, found && photoOf(found.draft));

  const steps = { errors, showErrors, goTo };
  const { photo } = state;
  return (
    <div className="new-campaign">
      <ErrorSummary ref={summary} errors={errors} />
      <SuggestionStatus suggested={suggestion.suggested} />
      <StepHeading ref={heading} step={step} />
      {step === 1 && <PhotoStep photo={state} {...steps} />}
      {step === 2 && photo && <FactsStep {...{ facts, setFacts, suggestion, photo, draft }} {...steps} />}
      {step === 3 && photo && <TextStep photo={photo} facts={facts} {...browser} {...steps} />}
    </div>
  );
}
