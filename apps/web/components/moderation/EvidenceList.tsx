import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { dayOf, type Evidence } from "../../lib/moderation";

/** The evidence records of a campaign. The address shows as plain text, not as a link, because the shelter gave it. */
export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  const t = useTranslations("Moderation");
  const locale = useLocale() as Locale;
  if (evidence.length === 0) return <p>{t("noEvidence")}</p>;
  return (
    <ul className="moderation-evidence">
      {evidence.map((item, index) => (
        <li key={index} className="moderation-text">
          {t("evidenceFile", { type: item.content_type, date: dayOf(item.created_at, locale), uri: item.uri })}
        </li>
      ))}
    </ul>
  );
}
