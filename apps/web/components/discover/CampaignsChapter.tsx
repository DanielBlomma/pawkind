import { useTranslations } from "next-intl";

import type { PublicView } from "../../lib/publicCampaign";
import { BrowsePage } from "../BrowsePage";

/** Chapter 03 of Discover on cream, ported from the artifact: the chips and the campaign list. The header Donate links here. */
export function CampaignsChapter({ list }: { list: PublicView[] | null }) {
  const t = useTranslations("Browse");
  const heading = (
    <div>
      <p className="list-chapter">{t("chapter")}</p>
      <h2 className="list-title">{t("listTitle")}</h2>
    </div>
  );
  return (
    <section id="campaigns" className="pk-cream discover-list">
      <div className="list-inner">
        <BrowsePage initial={list} heading={heading} />
      </div>
    </section>
  );
}
