import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import type { Ref } from "react";

import type { Errors } from "./types";

/**
 * The error summary (GOV.UK pattern): role alert, so a screen reader says all errors, with a link to each field.
 * The form moves the focus to it after a failed Continue.
 */
export function ErrorSummary({ errors, ref }: { errors: Errors; ref: Ref<HTMLDivElement> }) {
  const t = useTranslations("NewCampaign");
  const list = Object.entries(errors);
  if (list.length === 0) return null;
  return (
    <div ref={ref} tabIndex={-1} className="new-campaign-summary">
      <StatusMessage tone="danger" title={t("errorSummary")}>
        <ul>
          {list.map(([field, text]) => (
            <li key={field}>
              <a href={`#nc-${field}`} className="pk-link">
                {text}
              </a>
            </li>
          ))}
        </ul>
      </StatusMessage>
    </div>
  );
}
