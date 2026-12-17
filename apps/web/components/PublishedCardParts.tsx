import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Campaign } from "../lib/campaigns";
import { DemoDonations } from "./DemoDonations";

/** The parts of a published campaign card: the demo donations and "Write update". A Draft has neither. */
export function PublishedCardParts({ campaign }: { campaign: Campaign }) {
  const t = useTranslations("Shelter");
  return (
    <>
      <DemoDonations campaign={campaign} />
      {/* The card heading describes the link, so a screen reader says which campaign "Write update" is for. */}
      <Link
        href={`/campaigns/${campaign.id}/update`}
        className="pk-button pk-button--secondary"
        aria-describedby={`card-${campaign.id}`}
      >
        {t("writeUpdate")}
      </Link>
    </>
  );
}
