import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { dayOf, type QueueCampaign } from "../../lib/moderation";
import { textLang } from "../../lib/moderationItem";
import { EvidenceLink } from "./EvidenceLink";

type Props = { campaign: Pick<QueueCampaign, "id" | "name" | "evidence">; name: string };

/**
 * The evidence records of a campaign. The file name shows as plain text, because the shelter gave it (#2669). The API
 * gives the file of the first record (B-156).
 */
export function EvidenceList({ campaign, name }: Props) {
  const t = useTranslations("Moderation");
  const locale = useLocale() as Locale;
  const { id, evidence } = campaign;
  if (evidence.length === 0) return <p>{t("noEvidence")}</p>;
  return (
    <ul className="moderation-evidence">
      {evidence.map((item, index) => (
        <li key={index}>
          <p className="moderation-text">
            {t("evidenceFile", { type: item.content_type, date: dayOf(item.created_at, locale), uri: item.uri })}
          </p>
          {index === 0 && <EvidenceLink id={id} name={name} lang={textLang(campaign.name, locale)} file={item} />}
        </li>
      ))}
    </ul>
  );
}
