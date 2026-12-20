import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { PublicView } from "../../lib/publicCampaign";
import { LiveDot, Play } from "./icons";
import { StoryAmount } from "./StoryAmount";
import { StoryScenes } from "./StoryScenes";

export const storyId = "milo-vaccines";

/** The film panel: the demo photo with the featured campaign, the player row with the amount, and the scenes. */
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
      <div className="story-player">
        <div className="story-now">
          <Link href={`/campaigns/${storyId}`} className="story-play" aria-label={t("Discover.readStory")}>
            <Play size={16} />
          </Link>
          <div>
            <p className="story-now-label">{t("Discover.nowPlaying")}</p>
            <p className="story-now-scene">{t("Discover.nowScene")}</p>
          </div>
        </div>
        <div className="story-give">
          <StoryAmount view={list?.find((view) => view.campaign.id === storyId)} failed={!list} />
          <Link href={`/campaigns/${storyId}/donate`} className="story-donate">
            {t("Campaign.donate", { animal: "Milo" })}
          </Link>
        </div>
      </div>
      <StoryScenes />
    </div>
  );
}
