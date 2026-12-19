import { useTranslations } from "next-intl";

import type { PublicView } from "../../lib/publicCampaign";
import { BrowsePage } from "../BrowsePage";

/** Chapter 03 of Discover, on cream: the search, the filters and the campaign list. The header Donate links here. */
export function CampaignsChapter({ list }: { list: PublicView[] | null }) {
  const t = useTranslations("Browse");
  return (
    <section id="campaigns" className="discover-section discover-list">
      <div className="discover-inner">
        <p className="chapter-label">{t("chapter")}</p>
        <h2 className="discover-title">{t("listTitle")}</h2>
        <p>{t("intro")}</p>
        <BrowsePage initial={list} />
      </div>
    </section>
  );
}
