import { useState } from "react";

import type { DraftPartName } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import type { Errors } from "../newCampaign/types";
import { DraftField } from "./DraftField";
import type { SaveStatus } from "./saveStatus";
import type { DraftText } from "./useDraftText";

/** status: of the automatic save. */
export type DraftFieldsProps = { campaign: EditorCampaign; text: DraftText; errors: Errors; status: SaveStatus | null; disabled: boolean };

/** The text fields. The status is next to the field that changed last, or to the first field for the first save of a draft. */
export function DraftFields({ campaign, text, errors, status, disabled }: DraftFieldsProps) {
  const [changed, setChanged] = useState<DraftPartName>("title");
  return text.draft.map(({ part, sources }) => (
    <DraftField
      key={part}
      name={part}
      value={text.parts[part]}
      onChange={(value) => {
        setChanged(part);
        text.setPart(part, value);
      }}
      error={errors[part]}
      sources={sources}
      campaign={campaign}
      disabled={disabled}
      status={part === changed ? status : null}
    />
  ));
}
