import { useTranslations } from "next-intl";

import { DemoPhoto } from "./DemoPhoto";
import { PawHeart } from "./icons";

/** Chapter 01 of Discover: the idea of PawKind as one story, with a photo card and a quote. */
export function StoryChapter() {
  const t = useTranslations("Discover");
  return (
    <section className="pk-dark discover-section">
      <div className="discover-inner">
        <p className="chapter-label">{t("storyChapter")}</p>
        <div className="discover-split">
          <h2 className="discover-title">{t("storyTitle")}</h2>
          <p className="discover-lead">{t("storyText")}</p>
        </div>
        <figure className="discover-story-card">
          {/* A film time code: decoration only. */}
          <p className="discover-timecode" aria-hidden="true">
            {t("timecode")}
          </p>
          <DemoPhoto src="/photos/kitten-in-hand.webp" alt={t("storyPhotoAlt")} width={1000} height={667} />
          <figcaption className="discover-quote">
            <PawHeart />
            <blockquote>
              <p>{t("storyQuote")}</p>
            </blockquote>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
