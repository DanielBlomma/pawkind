import type { FactsInput } from "../../lib/newCampaign";
import { draftOf } from "../../lib/newCampaignDraft";
import { CampaignEditor } from "../draftEditor/CampaignEditor";
import type { Edits, SetEdits } from "../draftEditor/useDraftText";
import type { Photo, StepProps } from "./types";

type Props = StepProps & { id: string; photo: Photo; facts: FactsInput; edits: Edits; setEdits: SetEdits };

/** Step 3: the editor of the campaign text with the live preview (B-179). It keeps the draft in the browser at once (B-180). */
export function TextStep({ id, photo, facts, goTo, ...editor }: Props) {
  const draft = draftOf(photo, facts);
  return draft && <CampaignEditor campaign={{ id, ...draft }} onBack={() => goTo(2)} {...editor} />;
}
