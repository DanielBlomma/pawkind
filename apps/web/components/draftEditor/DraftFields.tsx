import { useState } from "react";

import type { DraftPartName } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import type { Errors } from "../newCampaign/types";
import { DraftField } from "./DraftField";
import type { SaveStatus } from "./saveStatus";
import { SourceFacts } from "./SourceFacts";
import { StorySuggestions } from "./StorySuggestions";
import type { AiText } from "./useAiDraft";
import type { DraftText } from "./useDraftText";

export type DraftFieldsProps = {
  campaign: EditorCampaign;
  text: DraftText;
  ai: AiText;
  errors: Errors;
  /** Of the automatic save. */
  status: SaveStatus | null;
  disabled: boolean;
};

/** The text fields. The status is next to the field that changed last, or to the first field for the first save of a draft. */
export function DraftFields({ campaign, text, ai, errors, status, disabled }: DraftFieldsProps) {
  const [changed, setChanged] = useState<DraftPartName>("title");
  function change(part: DraftPartName, value: string) {
    setChanged(part);
    text.setPart(part, value);
  }
  return text.draft.map(({ part, sources }) => (
    <DraftField
      key={part}
      name={part}
      value={text.parts[part]}
      onChange={(value) => change(part, value)}
      error={errors[part]}
      campaign={campaign}
      disabled={disabled}
      status={part === changed ? status : null}
    >
      {part === "story" && (
        <StorySuggestions campaign={campaign} story={text.parts.story} ai={ai} onUse={(value) => change("story", value)} disabled={disabled} />
      )}
      <SourceFacts id={`nc-${part}-sources`} facts={sources} campaign={campaign} />
    </DraftField>
  ));
}
