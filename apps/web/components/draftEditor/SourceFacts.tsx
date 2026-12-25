import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { DraftFact } from "../../lib/campaignDraft";
import { formatMoney } from "../../lib/money";
import type { EditorCampaign } from "../../lib/ownCampaignMap";

/** The facts of the shelter that a part of the draft comes from, with the labels of step 2. */
// The shelter text of age and care need keeps its language (#3389): of the demo facts, or of the saved API campaign.
const savedText: DraftFact[] = ["age", "careNeed"];

export function SourceFacts({ id, facts, campaign }: { id: string; facts: DraftFact[]; campaign: EditorCampaign }) {
  const t = useTranslations("NewCampaign");
  const title = useTranslations("DraftEditor")("sourcesTitle");
  const locale = useLocale() as Locale;
  const labels: Record<DraftFact, string> = {
    animalName: t("animalNameLabel"),
    species: t("speciesLegend"),
    age: t("ageTerm"),
    careNeed: t("careNeedLabel"),
    target: t("targetTerm"),
  };
  const values: Record<DraftFact, string> = {
    animalName: campaign.animalName,
    species: t(`species.${campaign.species}`),
    age: campaign.age,
    careNeed: campaign.careNeed,
    target: formatMoney(campaign.target, locale),
  };
  return (
    <div id={id} className="draft-sources">
      <p className="draft-sources-title">{title}</p>
      <dl>
        {facts.map((fact) => (
          <div key={fact}>
            <dt>{labels[fact]}</dt>
            <dd lang={savedText.includes(fact) ? (campaign.factsLocale ?? campaign.locale) : undefined}>{values[fact]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
