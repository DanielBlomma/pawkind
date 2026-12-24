import { FieldError } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import type { DraftFact } from "../../lib/campaignDraft";
import { draftTextMax, type DraftPartName } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { SourceFacts } from "./SourceFacts";

interface Props {
  name: DraftPartName;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  sources: DraftFact[];
  campaign: EditorCampaign;
  disabled?: boolean;
}

/** One part of the draft in a native textarea, with its source facts next to it. The id matches the error summary.
 * The spell check uses the language of the text: of an API campaign, else of the page (B-124). */
export function DraftField({ name, value, onChange, error, sources, campaign, disabled }: Props) {
  const t = useTranslations("DraftEditor");
  const id = `nc-${name}`;
  const pageLocale = useLocale();
  const described = [`${id}-sources`, `${id}-hint`, error ? `${id}-error` : ""].filter(Boolean).join(" ");
  return (
    <div className="draft-part">
      <div className="pk-field">
        <label className="pk-label" htmlFor={id}>
          {t(`parts.${name}`)}
        </label>
        <span id={`${id}-hint`} className="pk-hint">
          {t("partHint", { max: draftTextMax })}
        </span>
        {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
        <textarea
          id={id}
          className="pk-input draft-text"
          rows={name === "story" ? 6 : 3}
          maxLength={draftTextMax}
          spellCheck
          lang={campaign.locale ?? pageLocale}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          disabled={disabled}
        />
      </div>
      <SourceFacts id={`${id}-sources`} facts={sources} campaign={campaign} />
    </div>
  );
}
