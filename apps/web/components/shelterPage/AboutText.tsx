import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { shownText } from "../../lib/shelterPage/shownText";
import type { ShelterPageData } from "../../lib/shelterPage/types";
import { TranslationNote } from "../TranslationNote";

type Props = { page: Pick<ShelterPageData, "id" | "about" | "about_locale" | "about_translation"> };

/** The about text as visitors read it, with the note about its language (B-148). No text: nothing. */
export function AboutText({ page }: Props) {
  const { value, source, lang } = shownText(page.about, page.about_translation, page.about_locale, useLocale() as Locale);
  if (!value) return null;
  return (
    <>
      <p className="shelter-about" lang={lang}>
        {value}
      </p>
      <TranslationNote text={source} href={`/shelter/${encodeURIComponent(page.id)}`} />
    </>
  );
}
