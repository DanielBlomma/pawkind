import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { Campaign } from "../lib/campaigns";
import { DemoDonations } from "./DemoDonations";

/** The parts of a published campaign card: the demo donations and "Write update". A Draft has neither. */
export function PublishedCardParts({ campaign }: { campaign: Campaign }) {
  const t = useTranslations("Shelter");
  const locale = useLocale() as Locale;
  return (
    <>
      <DemoDonations campaign={campaign} />
      {/* The label adds the campaign name, so each "Write update" link of the list has its own name. */}
      <Link
        href={`/campaigns/${campaign.id}/update`}
        className="pk-button pk-button--secondary"
        aria-label={t("writeUpdateFor", { campaign: campaign.name[locale] })}
      >
        {t("writeUpdate")}
      </Link>
    </>
  );
}
