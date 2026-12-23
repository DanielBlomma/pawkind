import { useTranslations } from "next-intl";

import type { PublicView } from "../../lib/publicCampaign";
import type { ShelterSummary } from "../../lib/shelterList";
import { HeroBar } from "./HeroBar";
import { Play } from "./icons";

/** The top of Discover, ported from the artifact: a demo photo, the headline, two links and the bar of API counts. */
export function DiscoverHero({ list, shelters }: { list: PublicView[] | null; shelters: ShelterSummary[] | null }) {
  const t = useTranslations();
  return (
    <section className="pk-dark discover-hero">
      {/* The photo is decoration: the headline says what the page is about. */}
      <div className="hero-photo" aria-hidden="true">
        <div className="hero-photo-image" />
      </div>
      <p className="demo-tag hero-demo">{t("Discover.demoLabel")}</p>
      <div className="hero-body">
        <div className="hero-text">
          <p className="hero-eyebrow">{t("Discover.heroEyebrow")}</p>
          <h1 className="hero-title">
            {t.rich("Browse.title", { accent: (chunks) => <span className="hero-accent">{chunks}</span> })}
          </h1>
          <p className="hero-lead">{t("Discover.heroText")}</p>
          <div className="hero-actions">
            <a href="#campaigns" className="hero-find">
              {t("Discover.heroFind")}
            </a>
            <a href="#story" className="hero-story">
              <Play size={14} />
              {t("Discover.heroStory")}
            </a>
          </div>
        </div>
      </div>
      <HeroBar list={list} shelters={shelters} />
    </section>
  );
}
