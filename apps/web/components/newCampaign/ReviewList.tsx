import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { formatMoney } from "../../lib/money";
import type { NewCampaign } from "../../lib/newCampaignStore";

/** All facts of step 3. An empty age shows "Not provided" (GOV.UK check answers). */
export function ReviewList({ draft }: { draft: Omit<NewCampaign, "id"> }) {
  const t = useTranslations("NewCampaign");
  const locale = useLocale() as Locale;
  const rows: [string, string][] = [
    [t("animalNameLabel"), draft.animalName],
    [t("speciesLegend"), t(`species.${draft.species}`)],
    [t("ageTerm"), draft.age || t("notProvided")],
    [t("careNeedLabel"), draft.careNeed],
    [t("targetTerm"), formatMoney(draft.target, locale)],
    [t("evidenceLabel"), draft.evidenceName],
  ];
  return (
    <dl className="donate-summary">
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
