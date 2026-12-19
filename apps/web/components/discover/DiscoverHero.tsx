import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { discoverCounts } from "../../lib/discoverCounts";
import type { PublicView } from "../../lib/publicCampaign";
import { DemoPhoto } from "./DemoPhoto";

/** The top of Discover: the headline, one line of text, a link to Milo's story, a photo and the counts of the API. */
export function DiscoverHero({ list }: { list: PublicView[] | null }) {
  const t = useTranslations();
  const counts = list && discoverCounts(list);
  return (
    <section className="pk-dark discover-section discover-hero">
      <div className="discover-inner discover-split">
        <div>
          <h1 className="discover-headline">{t("Browse.title")}</h1>
          <p className="discover-lead">{t("Discover.heroText")}</p>
          <Link href="/campaigns/milo-vaccines" className="pk-button pk-button--primary discover-action">
            {t("Discover.heroLink")}
          </Link>
        </div>
        <DemoPhoto src="/photos/dog-and-kitten.webp" alt={t("Discover.heroPhotoAlt")} width={1000} height={667} priority />
      </div>
      {/* Real counts from the API. When the API does not answer, the bar is not on the page. */}
      {counts && (
        <ul className="discover-inner discover-counts" aria-label={t("Discover.countsLabel")}>
          <li>{t("Discover.openCampaigns", { count: counts.open })}</li>
          <li>{t("Discover.shelters", { count: counts.shelters })}</li>
        </ul>
      )}
    </section>
  );
}
