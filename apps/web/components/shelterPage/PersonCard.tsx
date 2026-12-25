import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { shownText } from "../../lib/shelterPage/shownText";
import type { Person } from "../../lib/shelterPage/types";
import { TranslationNote } from "../TranslationNote";
import { PagePhoto } from "./PagePhoto";

/** One person of the public team. The role and the text are in the page language when a translation exists (B-148). */
export function PersonCard({ person, href }: { person: Person; href: string }) {
  const t = useTranslations("ShelterPage");
  const { name, photo, demo } = person;
  const { value, source, lang } = shownText(person, person.translation, person.locale, useLocale() as Locale);
  return (
    <li className="team-card">
      <div className="team-photo">{photo && <PagePhoto photo={photo} name={name} demo={demo} />}</div>
      <p className="team-role" lang={lang}>
        {value.role}
      </p>
      <h3 className="team-name">{name}</h3>
      {value.text && (
        <p className="team-text" lang={lang}>
          {value.text}
        </p>
      )}
      <TranslationNote text={source} href={href} />
      {demo && !photo && <p className="demo-tag">{t("demoLabel")}</p>}
    </li>
  );
}
