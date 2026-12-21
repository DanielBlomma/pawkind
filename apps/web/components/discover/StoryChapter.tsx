import { useTranslations } from "next-intl";

import type { PublicView } from "../../lib/publicCampaign";
import { Shield } from "./icons";
import { StoryPanel } from "./StoryPanel";

/** Chapter 01 of Discover, ported from the artifact: the demo story of Milo as a film panel with four scenes. */
export function StoryChapter({ list }: { list: PublicView[] | null }) {
  const t = useTranslations("Discover");
  return (
    <section id="story" className="pk-dark discover-story">
      <div className="story-inner">
        <div className="story-head">
          <div>
            <p className="story-chapter">{t("storyChapter")}</p>
            <h2 className="story-title">{t.rich("storyTitle", { br: () => <br /> })}</h2>
          </div>
          <p className="story-text">{t("storyText")}</p>
        </div>
        <StoryPanel list={list} />
        <p className="story-verified">
          <Shield />
          {t("verified")}
        </p>
      </div>
    </section>
  );
}
