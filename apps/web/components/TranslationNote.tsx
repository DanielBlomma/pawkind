import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { DetailCampaign } from "../lib/publicCampaign";

/**
 * The note about the language of the text of a shelter (#3242). An automatic translation links to the page in the
 * original language. After a failed translation, the page shows the original text, and the note says so. A seed
 * campaign and a page in the original language show no note.
 */
export function TranslationNote({ campaign }: { campaign: DetailCampaign }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const original = campaign.original_locale;
  if (!original || original === locale) return null;
  const language = t(`Languages.${original}`);
  if (!campaign.translated) return <p className="campaign-translation">{t("Campaign.originalOnly", { language })}</p>;
  return (
    <p className="campaign-translation">
      {t("Campaign.translated", { language })}{" "}
      <Link href={`/campaigns/${campaign.id}`} locale={original} hrefLang={original} className="pk-link">
        {t("Campaign.showOriginal", { language })}
      </Link>
    </p>
  );
}
