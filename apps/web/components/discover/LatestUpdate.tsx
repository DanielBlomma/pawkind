import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { CampaignUpdate } from "../../lib/campaignTypes";
import { formatDate } from "../../lib/date";
import { langOf } from "../../lib/updateList";

/** The newest update of the featured campaign, as a small card. The text stays plain text (#2135). */
export function LatestUpdate({ update }: { update: CampaignUpdate }) {
  const t = useTranslations("Discover");
  const locale = useLocale() as Locale;
  return (
    <div className="discover-update">
      <p className="discover-update-date">{t("latestUpdate", { date: formatDate(update.date, locale) })}</p>
      <p lang={langOf(update, locale)}>{update.text[locale]}</p>
    </div>
  );
}
