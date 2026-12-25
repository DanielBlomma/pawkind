import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Link } from "../../i18n/navigation";
import type { PublicView } from "../../lib/publicCampaign";
import type { ShelterPageData } from "../../lib/shelterPage/types";
import { usePlaceLine } from "../usePlaceLine";
import { AboutText } from "./AboutText";
import { HeroPhoto } from "./HeroPhoto";
import { ShelterStats } from "./ShelterStats";

export type PageHead = Pick<ShelterPageData, "id" | "name" | "place" | "photo" | "about" | "about_locale" | "about_translation">;
/** The edit mode puts its controls in place of the photo, the place and the about text. */
export type HeroSlots = { photo?: ReactNode; place?: ReactNode; about?: ReactNode };

/** The hero of the shelter page (artifact Shelter.dc.html): photo, place, name, about text and the counts. */
export function ShelterHero({ head, views, slots = {} }: { head: PageHead; views: PublicView[]; slots?: HeroSlots }) {
  const t = useTranslations("ShelterPage");
  const line = usePlaceLine()(head.place);
  const eyebrow = line ? t("eyebrow", { place: line }) : t("eyebrowNoPlace");
  return (
    <section className="pk-dark shelter-hero">
      <HeroPhoto photo={head.photo} />
      <div className="shelter-hero-text">
        <Link href="/#map" className="shelter-back">
          {t("back")}
        </Link>
        {slots.place ?? <p className="shelter-eyebrow">{eyebrow}</p>}
        <h1 className="shelter-title">{head.name}</h1>
        {slots.about ?? <AboutText page={head} />}
        <div className="shelter-actions">
          <a href="#campaigns" className="shelter-cta">
            {t("seeCampaigns")}
          </a>
          {slots.photo}
        </div>
      </div>
      <ShelterStats views={views} />
    </section>
  );
}
