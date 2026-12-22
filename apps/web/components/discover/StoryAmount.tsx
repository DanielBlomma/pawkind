import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { formatMoney } from "../../lib/money";
import type { PublicView } from "../../lib/publicCampaign";

/** The raised amount of Milo's campaign from the API. When the API does not answer, the same error as the list. */
export function StoryAmount({ view, failed }: { view?: PublicView; failed: boolean }) {
  const t = useTranslations();
  const format = useFormatter();
  const locale = useLocale() as Locale;
  if (failed) return <p className="story-error">{t("Browse.loadError")}</p>;
  if (!view) return null;
  const { raised, target } = view.campaign;
  const percent = format.number(target > 0 ? raised / target : 0, { style: "percent", maximumFractionDigits: 0 });
  return (
    <div className="story-amount" data-pk-mask="featured-amount">
      <p>
        <b>{formatMoney(raised, locale)}</b> <span>{t("Discover.raisedOf", { target: formatMoney(target, locale) })}</span>
      </p>
      <p className="story-funded">{t("Discover.funded", { percent })}</p>
    </div>
  );
}
