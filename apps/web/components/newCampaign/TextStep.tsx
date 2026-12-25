import type { FactsInput } from "../../lib/newCampaign";
import { draftOf } from "../../lib/newCampaignDraft";
import { CampaignEditor } from "../draftEditor/CampaignEditor";
import type { Edits, SetEdits } from "../draftEditor/useDraftText";
import type { Photo, StepProps } from "./types";

type Props = StepProps & { photo: Photo; facts: FactsInput; edits: Edits; setEdits: SetEdits };

/** Step 3: the editor of the campaign text with the live preview, then Send or Save as draft (B-179). */
export function TextStep({ photo, facts, goTo, ...editor }: Props) {
  const draft = draftOf(photo, facts);
  return draft && <CampaignEditor campaign={draft} onBack={() => goTo(2)} {...editor} />;
}
