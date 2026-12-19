import { Button, FieldError, Radio, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { useHydrated } from "../../lib/useHydrated";
import { ReportNote } from "./ReportNote";
import type { ReportError } from "./useReport";

const reasons = ["duplicate", "photo_not_own", "wrong_facts", "other"] as const;

type Props = {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  sendingNow: boolean;
  missingCount: number;
  error: ReportError | null;
};

/** One reason (no default) and an optional note. The controls wait for the hydration (#2413) and the request. */
export function ReportForm({ onSubmit, sendingNow, missingCount, error }: Props) {
  const t = useTranslations();
  const disabled = !useHydrated() || sendingNow;
  return (
    <form onSubmit={onSubmit} noValidate>
      <p>{t("Report.intro")}</p>
      {error && <StatusMessage tone="danger" title={t(`Report.errors.${error}`)} />}
      <fieldset className="pk-fieldset">
        <legend className="pk-legend">{t("Report.reasonLegend")}</legend>
        {missingCount > 0 && (
          <div role="alert" key={missingCount}>
            <FieldError>{t("Report.reasonMissing")}</FieldError>
          </div>
        )}
        {reasons.map((reason) => (
          <Radio
            key={reason}
            name="reason"
            value={reason}
            label={t(`Moderation.reasons.${reason}`)}
            disabled={disabled}
          />
        ))}
      </fieldset>
      <ReportNote disabled={disabled} />
      <Button type="submit" variant="secondary" disabled={disabled}>
        {t("Report.send")}
      </Button>
    </form>
  );
}
