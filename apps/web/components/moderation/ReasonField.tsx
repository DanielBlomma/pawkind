import { FieldError } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useId, type Ref } from "react";

type Props = { ref: Ref<HTMLTextAreaElement>; emptyCount: number; disabled: boolean };

/**
 * The one text field of a rejection. emptyCount counts the pushes of Reject with an empty reason: each push makes a
 * new alert, so a screen reader says the error again.
 */
export function ReasonField({ ref, emptyCount, disabled }: Props) {
  const t = useTranslations("Moderation");
  const id = useId();
  return (
    <div className="pk-field">
      <label className="pk-label" htmlFor={id}>
        {t("reasonLabel")}
      </label>
      <span id={`${id}-hint`} className="pk-hint">
        {t("reasonHint")}
      </span>
      {emptyCount > 0 && (
        <div role="alert" key={emptyCount}>
          <FieldError id={`${id}-error`}>{t("reasonEmpty")}</FieldError>
        </div>
      )}
      <textarea
        ref={ref}
        id={id}
        className="pk-input moderation-reason"
        rows={3}
        maxLength={500}
        disabled={disabled}
        aria-invalid={emptyCount > 0 ? true : undefined}
        aria-describedby={emptyCount ? `${id}-hint ${id}-error` : `${id}-hint`}
      />
    </div>
  );
}
