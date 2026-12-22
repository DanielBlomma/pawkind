import { useTranslations } from "next-intl";

import type { PublicView } from "../../lib/publicCampaign";
import { LiveDot } from "./icons";
import { StoryPlayer } from "./StoryPlayer";
import { StoryScenes } from "./StoryScenes";

/** The film panel: the demo photo with the featured campaign, the player row and the scenes. */
export function StoryPanel({ list }: { list: PublicView[] | null }) {
  const t = useTranslations();
  return (
    <div className="story-panel">
      <div className="story-photo">
        <div className="story-photo-image" role="img" aria-label={t("Discover.storyPhotoAlt")} />
        <div className="story-photo-top">
          <p>
            <LiveDot />
            {"\u00a0 "}
            {t("Discover.storyPlace")}
          </p>
          <p className="demo-tag">{t("Discover.demoLabel")}</p>
        </div>
        <div>
          <p className="story-featured">{t("Discover.featured")}</p>
          <h3 className="story-name">{t("Discover.featuredTitle")}</h3>
          <p className="story-summary">{t("Discover.featuredText")}</p>
        </div>
      </div>
      <StoryPlayer list={list} />
      <StoryScenes />
    </div>
  );
}
