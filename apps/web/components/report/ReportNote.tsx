import { useTranslations } from "next-intl";
import { useId } from "react";

/** The optional note of a report: plain text, 500 characters or less, as the API allows. */
export function ReportNote({ disabled }: { disabled: boolean }) {
  const t = useTranslations("Report");
  const id = useId();
  return (
    <div className="pk-field">
      <label className="pk-label" htmlFor={id}>
        {t("noteLabel")}
      </label>
      <span id={`${id}-hint`} className="pk-hint">
        {t("noteHint")}
      </span>
      <textarea
        id={id}
        name="note"
        className="pk-input"
        rows={3}
        maxLength={500}
        disabled={disabled}
        aria-describedby={`${id}-hint`}
      />
    </div>
  );
}
