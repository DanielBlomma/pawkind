import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { PublicView } from "../../lib/publicCampaign";
import { Play } from "./icons";
import { StoryAmount } from "./StoryAmount";

const storyId = "milo-vaccines";

/**
 * The player row of the film panel: the link to Milo's story, the amount of the API and the Donate link. When the API
 * answers with no Milo campaign, the two links are not on the page, because the campaign pages are not there.
 */
export function StoryPlayer({ list }: { list: PublicView[] | null }) {
  const t = useTranslations();
  const view = list?.find(({ campaign }) => campaign.id === storyId);
  const links = !list || view;
  return (
    <div className="story-player">
      <div className="story-now">
        {links && (
          <Link href={`/campaigns/${storyId}`} className="story-play" aria-label={t("Discover.readStory")}>
            <Play size={16} />
          </Link>
        )}
        <div>
          <p className="story-now-label">{t("Discover.nowPlaying")}</p>
          <p className="story-now-scene">{t("Discover.nowScene")}</p>
        </div>
      </div>
      <div className="story-give">
        <StoryAmount view={view} failed={!list} />
        {links && (
          <Link
            href={`/campaigns/${storyId}/donate`}
            className="story-donate"
            data-visit="click"
            data-campaign={storyId}
          >
            {t("Campaign.donate", { animal: "Milo" })}
          </Link>
        )}
      </div>
    </div>
  );
}
