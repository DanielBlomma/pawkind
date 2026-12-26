import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { PublicView } from "../lib/publicCampaign";
import { choiceQuery, sponsorshipParts, type SponsorshipChoice } from "../lib/sponsorship";
import { ConfirmSponsorship } from "./ConfirmSponsorship";
import { SimulationNotice } from "./SimulationNotice";
import { SponsorshipParts } from "./SponsorshipParts";

/** Screen 8, the review step: the sponsor checks the part of each campaign before the simulated sponsorship, and confirms it. */
export function SponsorReviewPage({ choice, views }: { choice: SponsorshipChoice; views?: PublicView[] }) {
  const t = useTranslations("Sponsors");
  const discovery = `/sponsors${choiceQuery(choice)}`;
  return (
    <>
      <p>
        <Link href={discovery} className="pk-link campaign-text-link">
          {t("back")}
        </Link>
      </p>
      <h1>{t("reviewTitle")}</h1>
      <SimulationNotice flow="Sponsors" />
      <p>{t("reviewIntro")}</p>
      <SponsorshipParts parts={sponsorshipParts(choice)} amount={choice.amount} views={views} />
      <p>
        <Link href={discovery} className="pk-link campaign-text-link">
          {t("change")}
        </Link>
      </p>
      <div className="pk-card">
        <ConfirmSponsorship choice={choice} />
      </div>
    </>
  );
}
