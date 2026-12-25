import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { localText, type QueueCampaign } from "../../lib/moderation";
import { textLang } from "../../lib/moderationItem";
import { formatMoney } from "../../lib/money";
import { TranslationFacts } from "./TranslationFacts";

/** The facts that the shelter gave for the campaign, then its translation (B-66). A missing fact shows "Not given". */
export function CampaignFacts({ campaign }: { campaign: QueueCampaign }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const { animal, cause, target } = campaign;
  const species = t.has(`Species.${animal.species}`) ? t(`Species.${animal.species}`) : animal.species;
  const ready = campaign.translation?.state === "ready";
  const text = (key: "purpose" | "verification" | "story") => [key, localText(campaign[key], locale), textLang(campaign[key], locale)] as const;
  const all: (readonly [string, string, string?])[] = [
    ["shelter", campaign.shelter.name],
    ["animal", t("Shelter.animal", { animal: animal.name, species })],
    ["cause", cause ? (t.has(`Causes.${cause}`) ? t(`Causes.${cause}`) : cause) : ""],
    ["target", target === null ? "" : formatMoney(target, locale)],
    text("purpose"),
    text("verification"),
    text("story"),
  ];
  // When the translation is ready, TranslationFacts shows the purpose and the story next to the translation.
  const facts = ready ? all.filter(([key]) => key !== "purpose" && key !== "story") : all;
  return (
    <>
      <dl className="moderation-facts">
        {facts.map(([key, value, lang]) => (
          <div key={key}>
            <dt>{t(`Moderation.${key}`)}</dt>
            <dd className="moderation-text" lang={lang}>
              {value || t("Moderation.missing")}
            </dd>
          </div>
        ))}
      </dl>
      <TranslationFacts campaign={campaign} />
    </>
  );
}
