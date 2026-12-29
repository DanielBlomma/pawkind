import { useLocale, useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import type { DonorCampaign } from "../../lib/myAnimals";
import { originalLang } from "../../lib/translationState";
import { UpdateItem } from "../UpdateItem";

/**
 * The animals of the donor: each campaign with a donation or a follow, a link to its campaign page, Following as
 * text, and the newest progress update or "No update yet".
 */
export function AnimalList({ campaigns }: { campaigns: DonorCampaign[] }) {
  const t = useTranslations("Donor");
  const locale = useLocale() as Locale;
  return (
    <section aria-labelledby="donor-animals" className="donor-section">
      <h2 id="donor-animals">{t("animalsTitle")}</h2>
      <ul className="donor-list">
        {campaigns.map(({ id, name, followed, newest_update: update, ...source }) => (
          <li key={id} className="donor-item">
            <h3>
              <Link href={`/campaigns/${id}`} className="pk-link" lang={originalLang(source, locale)}>
                {name[locale]}
              </Link>
            </h3>
            {followed && <p>{t("following")}</p>}
            <p className="donor-update-title">{t("newestUpdate")}</p>
            {update ? (
              <ul className="campaign-updates">
                <UpdateItem update={{ date: update.date, text: update.text[locale], lang: langOf(update.locale, locale) }} />
              </ul>
            ) : (
              <p>{t("noUpdate")}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The language of the update text when it is not the language of the page (WCAG 3.1.2). */
const langOf = (text: Locale | null, page: Locale) => (text && text !== page ? text : undefined);
