import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { HistoryEntry } from "../../lib/historyEntry";
import { dayOf } from "../../lib/moderation";

/** The decisions, in the sequence of the list (newest first). Each line: date, moderator, action and reason. */
export function HistoryList({ entries }: { entries: HistoryEntry[] }) {
  const t = useTranslations("Moderation");
  const locale = useLocale() as Locale;
  if (entries.length === 0) return <p>{t("historyEmpty")}</p>;
  return (
    <>
      <p>{t("historyIntro")}</p>
      <ol className="pk-card moderation-history">
        {entries.map((entry, index) => (
          <li key={index}>
            <dl>
              <dt>{t("date")}</dt>
              <dd>{dayOf(entry.created_at, locale)}</dd>
              <dt>{t("moderator")}</dt>
              <dd>{entry.moderator ?? t("unknownModerator")}</dd>
              <dt>{t("action")}</dt>
              <dd>{t.has(`actions.${entry.action}`) ? t(`actions.${entry.action}`) : entry.action}</dd>
              <dt>{t("reason")}</dt>
              <dd className="moderation-text">{entry.reason ?? t("noReason")}</dd>
            </dl>
          </li>
        ))}
      </ol>
    </>
  );
}
