import { FieldError } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import { updateTextMax } from "../../lib/campaignUpdates";

interface Props {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

/** The required text of the update: a native textarea with the browser spell check in the page language (B-124). The id nc-text is the target of the link in the error summary. */
export function UpdateTextField({ value, onChange, error, disabled }: Props) {
  const t = useTranslations("Update");
  const locale = useLocale();
  const describedBy = error ? "nc-text-hint nc-text-error" : "nc-text-hint";
  return (
    <div className="pk-field">
      <label className="pk-label" htmlFor="nc-text">
        {t("textLabel")}
      </label>
      <span id="nc-text-hint" className="pk-hint">
        {t("textHint", { max: updateTextMax })}
      </span>
      {error ? <FieldError id="nc-text-error">{error}</FieldError> : null}
      <textarea
        id="nc-text"
        className="pk-input update-text"
        rows={6}
        maxLength={updateTextMax}
        spellCheck
        lang={locale}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
      />
    </div>
  );
}
