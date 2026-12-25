import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { TextSource } from "../lib/translationState";

/**
 * The note about the language of a text of a shelter (#3242), on the campaign page and the shelter page (B-148). An
 * automatic translation links to the same page (href) in the original language. After a failed translation, the page
 * shows the original text, and the note says so. A text with no known language (a seed campaign) and a page in the
 * original language show no note.
 */
export function TranslationNote({ text, href }: { text: TextSource; href: string }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const original = text.original_locale;
  if (!original || original === locale) return null;
  const language = t(`Languages.${original}`);
  if (!text.translated) return <p className="campaign-translation">{t("Campaign.originalOnly", { language })}</p>;
  return (
    <p className="campaign-translation">
      {t("Campaign.translated", { language })}{" "}
      <Link href={href} locale={original} hrefLang={original} className="pk-link">
        {t("Campaign.showOriginal", { language })}
      </Link>
    </p>
  );
}
