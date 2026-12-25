import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { DemoCampaign } from "../../lib/demo/demoTypes";
import { otherLang } from "../../lib/otherLang";

type Props = { id: string; campaign: Pick<DemoCampaign, "animalName" | "parts" | "locale"> };

/** The heading of a new campaign card: the sent title in its language, or the name of a Draft. */
export function NewCardTitle({ id, campaign }: Props) {
  const t = useTranslations("NewCampaign");
  const page = useLocale() as Locale;
  return (
    <h3 id={id} className="browse-name" lang={campaign.parts && otherLang(campaign.locale, page)}>
      {campaign.parts?.title ?? t("campaignName", { animal: campaign.animalName })}
    </h3>
  );
}
