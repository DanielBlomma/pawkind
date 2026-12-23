import { useTranslations } from "next-intl";
import { useId, type Ref } from "react";

import { causeValues } from "../../lib/demoTypes";

type Props = { ref: Ref<HTMLSelectElement>; invalid: boolean; disabled: boolean };

/** The type of help of a new campaign: the moderator selects it at the approval (B-66, #3244). No shelter field. */
export function CauseField({ ref, invalid, disabled }: Props) {
  const t = useTranslations();
  const id = useId();
  return (
    <div className="pk-field">
      <label className="pk-label" htmlFor={id}>
        {t("Moderation.cause")}
      </label>
      <span id={`${id}-hint`} className="pk-hint">
        {t("Moderation.causeHint")}
      </span>
      <select
        ref={ref}
        id={id}
        className="pk-select"
        defaultValue=""
        disabled={disabled}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={`${id}-hint`}
      >
        <option value="">{t("Moderation.causeEmpty")}</option>
        {causeValues.map((cause) => (
          <option key={cause} value={cause}>
            {t(`Causes.${cause}`)}
          </option>
        ))}
      </select>
    </div>
  );
}
