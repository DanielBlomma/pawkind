import type { Ref } from "react";

import { Link } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import type { CardCampaign } from "../../lib/publicCampaign";
import { originalLang } from "../../lib/translationState";

interface Props {
  campaign: CardCampaign;
  locale: Locale;
  linkRef?: Ref<HTMLAnchorElement>;
}

/** The name and the purpose of a Discover card. The original text in the other language has its lang (B-66). */
export function CardText({ campaign, locale, linkRef }: Props) {
  const lang = originalLang(campaign, locale);
  return (
    <>
      <h3 className="card-title" data-pk-mask="card-title">
        <Link href={`/campaigns/${campaign.id}`} className="browse-link" ref={linkRef} data-visit="click" lang={lang}>
          {campaign.name[locale]}
        </Link>
      </h3>
      <p className="card-summary" data-pk-mask="card-summary" lang={lang}>
        {campaign.purpose[locale]}
      </p>
    </>
  );
}
