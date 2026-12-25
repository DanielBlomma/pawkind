import { FieldError } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { draftTextMax, type DraftPartName } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { FieldHints } from "./FieldHints";
import type { SaveStatus } from "./saveStatus";

interface Props {
  name: DraftPartName;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  campaign: EditorCampaign;
  disabled?: boolean;
  status: SaveStatus | null;
  /** What is next to the field: the source facts, and the text suggestions of the story. */
  children: ReactNode;
}

/** One part of the draft in a native textarea, with its facts next to it. The spell check uses the language of the text (B-124). */
export function DraftField({ name, value, onChange, error, campaign, disabled, status, children }: Props) {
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
        <FieldHints id={`${id}-hint`} status={status} />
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
      <div>{children}</div>
    </div>
  );
}
