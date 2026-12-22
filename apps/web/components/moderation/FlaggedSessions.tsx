import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { formatDate, malaysiaDate, malaysiaTime } from "../../lib/date";
import type { FlaggedSession } from "../../lib/flagged";
import { localText } from "../../lib/moderation";

/**
 * The sessions that the bot model flags (B-72), only to look at: no button, because a flag is not a decision and
 * changes nothing. The group always shows, with a clear text when no session is flagged.
 */
export function FlaggedSessions({ sessions }: { sessions: FlaggedSession[] }) {
  const t = useTranslations("Moderation.flagged");
  const locale = useLocale() as Locale;
  function at(time: string) {
    const moment = new Date(time);
    return t("at", { date: formatDate(malaysiaDate(moment), locale), time: malaysiaTime(moment) });
  }
  return (
    <section aria-labelledby="moderation-flagged">
      <h2 id="moderation-flagged">{t("title")}</h2>
      <p>{t("byModel")}</p>
      <p>{t("noDecision")}</p>
      {sessions.length === 0 && <p>{t("empty")}</p>}
      {sessions.length > 0 && (
        <ul className="moderation-list">
          {sessions.map((item) => (
            <li key={item.session} className="pk-card moderation-flagged">
              <h3>{t("session", { session: item.session })}</h3>
              <dl className="moderation-facts">
                <dt>{t("first")}</dt>
                <dd>{at(item.first_at)}</dd>
                <dt>{t("last")}</dt>
                <dd>{at(item.last_at)}</dd>
                <dt>{t("events")}</dt>
                <dd>{item.events}</dd>
                <dt>{t("reason")}</dt>
                <dd className="moderation-text">{localText(item.reason, locale)}</dd>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
