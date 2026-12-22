import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { Duplicate } from "../../lib/duplicate";
import { localText } from "../../lib/moderation";
import { ownStatusKey } from "../../lib/ownCampaignMap";

type Status = keyof typeof ownStatusKey;

/** The possible duplicates of a campaign (B-33). Only a mark for the moderator; the texts of the other campaign are plain text. */
export function Duplicates({ duplicates }: { duplicates: Duplicate[] }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  if (duplicates.length === 0) return null;
  return (
    <div className="moderation-duplicates">
      <p className="moderation-mark">{t("Moderation.duplicateTitle")}</p>
      <p>{t("Moderation.duplicateHint")}</p>
      <ul>
        {duplicates.map(({ reason, campaign }) => {
          const key = ownStatusKey[campaign.status as Status];
          const status = key ? t(`Shelter.status.${key}`) : campaign.status;
          const name = localText(campaign.name, locale) || campaign.id;
          return (
            <li key={`${reason}-${campaign.id}`} className="moderation-text">
              {t(`Moderation.duplicate.${reason}`, { name, shelter: campaign.shelter.name, status })}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
