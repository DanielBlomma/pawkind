import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { dayOf, type Report } from "../../lib/moderation";

/**
 * The open reports of a campaign: the reason and the note of each. The note is untrusted text of a user (#2135), so it
 * is only a React text node: never HTML, never a link, never an action.
 */
export function Reports({ reports }: { reports: Report[] }) {
  const t = useTranslations("Moderation");
  const locale = useLocale() as Locale;
  return (
    <>
      <h4>{t("reportsTitle", { count: reports.length })}</h4>
      <ul className="moderation-reports">
        {reports.map((report, index) => (
          <li key={index}>
            <p className="moderation-report-reason">
              {t("reportLine", { reason: t(`reasons.${report.reason}`), date: dayOf(report.created_at, locale) })}
            </p>
            <p className="moderation-text">{report.note ?? t("noNote")}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
