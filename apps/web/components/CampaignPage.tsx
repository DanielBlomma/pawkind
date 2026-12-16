import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { CampaignView } from "../lib/campaigns";
import { formatDate } from "../lib/date";
import { formatMoney } from "../lib/money";
import { CampaignProgress } from "./CampaignProgress";

/** Screen 2: one campaign with its purpose, money, verification source, story, shelter and updates. */
export function CampaignPage({ view: { campaign, animal, shelter } }: { view: CampaignView }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const location = t(`Locations.${shelter.location}`);
  return (
    <>
      <h1>{campaign.name[locale]}</h1>
      <p className="demo-label">{t("Campaign.demoLabel")}</p>
      <Image
        className="campaign-image"
        src={animal.image}
        alt={t("Campaign.imageAlt", { species: animal.species, animal: animal.name })}
        width={640}
        height={360}
        unoptimized
        priority
      />
      <p>{t("Browse.animalAt", { animal: animal.name, shelter: shelter.name, location })}</p>
      <div className="campaign-progress">
        <CampaignProgress campaign={campaign} />
      </div>
      <Link href={`/campaigns/${campaign.id}/donate`} className="pk-button pk-button--primary campaign-donate">
        {t("Campaign.donate", { animal: animal.name })}
      </Link>

      <h2>{t("Campaign.purposeTitle")}</h2>
      <p>{campaign.purpose[locale]}</p>
      <dl className="campaign-money">
        <div>
          <dt>{t("Campaign.target")}</dt>
          <dd>{formatMoney(campaign.target, locale)}</dd>
        </div>
        <div>
          <dt>{t("Campaign.raised")}</dt>
          <dd>{formatMoney(campaign.raised, locale)}</dd>
        </div>
      </dl>

      <h2>{t("Campaign.verificationTitle")}</h2>
      <p>{campaign.verification[locale]}</p>

      <h2>{t("Campaign.storyTitle", { animal: animal.name })}</h2>
      <p>{campaign.story[locale]}</p>

      <h2>{t("Campaign.shelterTitle")}</h2>
      <p>{t("Campaign.shelterText", { shelter: shelter.name, location })}</p>

      <h2 id="updates">{t("Campaign.updatesTitle")}</h2>
      {campaign.updates.length === 0 ? (
        <p>{t("Campaign.noUpdates")}</p>
      ) : (
        <ol className="campaign-updates">
          {campaign.updates.map((update) => (
            <li key={update.date}>
              <time dateTime={update.date} className="campaign-update-date">
                {formatDate(update.date, locale)}
              </time>
              <p>{update.text[locale]}</p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
