import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { QueueCampaign } from "../../lib/moderation";
import { otherLocale } from "../../lib/translationState";

const parts = ["name", "purpose", "story"] as const;

/**
 * The automatic translation of an editor campaign next to the original text (B-66, #3242), or its state: while it
 * runs, the moderator loads the queue again; after a failure, donors see the original text.
 */
export function TranslationFacts({ campaign }: { campaign: QueueCampaign }) {
  const t = useTranslations();
  const { locale, translation } = campaign;
  if (!locale || !translation) return null;
  const other = otherLocale[locale];
  const names = { original: t(`Languages.${locale}`), language: t(`Languages.${other}`) };
  return (
    <div className="moderation-translation">
      <h4>{t("Moderation.translationTitle")}</h4>
      <p>{t(`Moderation.translation.${translation.state}`, names)}</p>
      {translation.state === "pending" && (
        <Button variant="secondary" onClick={() => location.reload()}>
          {t("Moderation.reload")}
        </Button>
      )}
      {translation.state === "ready" && (
        <dl className="moderation-facts">
          {parts.map((part) => (
            <div key={part}>
              <dt>{t(`Moderation.texts.${part}`)}</dt>
              <dd className="moderation-pair">
                <p className="moderation-pair-label">{t("Moderation.original", names)}</p>
                <p className="moderation-text" lang={locale}>
                  {campaign[part]?.[locale]}
                </p>
                <p className="moderation-pair-label">{t("Moderation.translated", names)}</p>
                <p className="moderation-text" lang={other}>
                  {campaign[part]?.[other]}
                </p>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
