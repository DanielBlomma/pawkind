import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { formatMoney } from "../../lib/money";
import type { PublicView } from "../../lib/publicCampaign";

/** The strip under the hero: the open campaigns and the sum raised of the sum of the targets. */
export function ShelterStats({ views }: { views: PublicView[] }) {
  const t = useTranslations("ShelterPage");
  const locale = useLocale() as Locale;
  const sum = (key: "raised" | "target") => views.reduce((total, view) => total + view.campaign[key], 0);
  // The design gives the target with no currency: "RM 330 / 800".
  const money = { raised: formatMoney(sum("raised"), locale), target: sum("target") };
  return (
    <dl className="shelter-stats">
      <div>
        <dt>{t("openCampaigns")}</dt>
        <dd>{views.length}</dd>
      </div>
      <div>
        <dt>{t("raisedSoFar")}</dt>
        <dd>{t.rich("raisedOf", { ...money, muted: (chunks) => <span className="shelter-muted">{chunks}</span> })}</dd>
      </div>
    </dl>
  );
}
