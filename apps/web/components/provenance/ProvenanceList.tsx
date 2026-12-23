import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { formatDate, malaysiaDate, malaysiaTime } from "../../lib/date";
import type { ProvenanceEntry } from "../../lib/provenance";

/**
 * The AI results and the approvals of a campaign in the order of the API (oldest first), in plain words (B-32). The
 * status is a word in a bordered label, never a colour alone (#2126). The approver shows only as a role, never an id.
 */
export function ProvenanceList({ entries }: { entries: ProvenanceEntry[] }) {
  const t = useTranslations("Provenance");
  const locale = useLocale() as Locale;
  if (entries.length === 0) return <p>{t("empty")}</p>;
  return (
    <>
      <p>{t("intro")}</p>
      <ol className="pk-card moderation-history provenance-list">
        {entries.map((entry, index) => {
          const moment = new Date(entry.at);
          const date = formatDate(malaysiaDate(moment), locale);
          return (
            <li key={index}>
              <p className="provenance-what">{t(`what.${entry.type}`)}</p>
              <dl>
                <dt>{t("when")}</dt>
                <dd>{t("at", { date, time: malaysiaTime(moment) })}</dd>
                <dt>{t("status")}</dt>
                <dd>
                  <span className="moderation-type">{t(`statuses.${entry.status}`)}</span>
                </dd>
                {entry.type === "ai_draft" && <dt>{t("model")}</dt>}
                {entry.type === "ai_draft" && <dd>{entry.model_version ?? t("noModel")}</dd>}
                {entry.approved_by && <dt>{t("by")}</dt>}
                {entry.approved_by && <dd>{t(`roles.${entry.approved_by.role}`)}</dd>}
              </dl>
            </li>
          );
        })}
      </ol>
    </>
  );
}
