import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatDate } from "../lib/date";
import type { Sponsorship } from "../lib/sponsorship";

/** The reference, the date and the simulated payment of a confirmed sponsorship. */
export function SponsorshipSummary({ sponsorship }: { sponsorship: Sponsorship }) {
  const t = useTranslations("Sponsors");
  const locale = useLocale() as Locale;
  return (
    <dl className="pk-card donate-summary">
      <div>
        <dt>{t("reference")}</dt>
        <dd>{sponsorship.reference}</dd>
      </div>
      <div>
        <dt>{t("date")}</dt>
        <dd>
          <time dateTime={sponsorship.date}>{formatDate(sponsorship.date, locale)}</time>
        </dd>
      </div>
      <div>
        <dt>{t("payment")}</dt>
        <dd>{t("simulatedLabel")}</dd>
      </div>
    </dl>
  );
}
