import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { PublicView } from "../../lib/publicCampaign";
import { BrowseCard } from "../BrowseCard";

/** The published campaigns of the shelter, with the same cards as Discover (B-75). */
export function ShelterCampaigns({ name, views }: { name: string; views: PublicView[] }) {
  const t = useTranslations("ShelterPage");
  const locale = useLocale() as Locale;
  return (
    <section id="campaigns" className="pk-dark shelter-section shelter-campaigns" aria-labelledby="shelter-campaigns">
      <div className="shelter-inner">
        <p className="shelter-chapter">{t("nowShowing", { name })}</p>
        <h2 id="shelter-campaigns" className="shelter-h2">
          {t("openCampaigns")}
        </h2>
        {views.length > 0 ? (
          <ul className="browse-list">
            {views.map((view) => (
              <BrowseCard key={view.campaign.id} view={view} locale={locale} />
            ))}
          </ul>
        ) : (
          <p className="shelter-empty">{t("noCampaigns", { name })}</p>
        )}
      </div>
    </section>
  );
}
