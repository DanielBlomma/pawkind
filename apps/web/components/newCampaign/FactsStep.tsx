import type { FormEvent } from "react";

import { draftOf } from "../../lib/newCampaignDraft";
import { FactFields } from "./FactFields";
import { FactsActions } from "./FactsActions";
import type { FactsProps, Photo, StepProps } from "./types";
import type { BrowserDraft } from "./useBrowserDraft";
import type { CreateDraft } from "./useCreateDraft";
import { useFactErrors } from "./useFactErrors";
import type { SuggestionState } from "./useSpeciesSuggestion";

type Props = StepProps & FactsProps & { suggestion: SuggestionState; photo: Photo; draft: CreateDraft } & Pick<BrowserDraft, "accept">;

/** Step 2: the verified facts. For a shelter in the API, Continue makes the draft (useCreateDraft). */
export function FactsStep({ facts, setFacts, errors, showErrors, goTo, suggestion, photo, draft, accept }: Props) {
  const factErrors = useFactErrors();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = factErrors(facts);
    const next = draftOf(photo, facts);
    if (Object.keys(found).length > 0 || !next) return showErrors(found);
    if (draft.create) return draft.create(next, facts.evidence);
    accept(next);
    goTo(3);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="pk-card">
      <FactFields facts={facts} setFacts={setFacts} errors={errors} suggestion={suggestion} locked={draft.locked} />
      <FactsActions draft={draft} onBack={() => goTo(1)} />
    </form>
  );
}
