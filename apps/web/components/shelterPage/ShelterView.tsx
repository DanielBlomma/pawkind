import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { PublicView } from "../../lib/publicCampaign";
import { ShelterCampaigns } from "./ShelterCampaigns";
import { ShelterHero, type HeroSlots, type PageHead } from "./ShelterHero";

type Props = { head: PageHead; views: PublicView[]; team: ReactNode; slots?: HeroSlots };

/** The shelter page (B-75): the hero, the links of the page, the campaigns and the team. */
export function ShelterView({ head, views, team, slots }: Props) {
  const t = useTranslations("ShelterPage");
  return (
    <div className="shelter-public">
      <ShelterHero head={head} views={views} slots={slots} />
      <nav aria-label={t("onThisPage")} className="pk-dark shelter-tabs">
        <a href="#campaigns">{t("campaignsLink")}</a>
        <a href="#team">{t("teamLink")}</a>
      </nav>
      <ShelterCampaigns name={head.name} views={views} />
      {team}
    </div>
  );
}
