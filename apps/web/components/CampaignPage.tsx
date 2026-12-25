import { useLocale } from "next-intl";

import type { Locale } from "../i18n/routing";
import type { DetailView } from "../lib/publicCampaign";
import { shownUpdates } from "../lib/updateList";
import { CampaignHero } from "./CampaignHero";
import { CampaignText } from "./CampaignText";
import { CampaignUpdates } from "./CampaignUpdates";
import { ReportCampaign } from "./report/ReportCampaign";
import { TranslationNote } from "./TranslationNote";

/** Screen 2: a campaign with its purpose, money, source, story, shelter, updates and Report. */
export function CampaignPage({ view }: { view: DetailView }) {
  const { campaign } = view;
  const locale = useLocale() as Locale;
  return (
    <>
      <CampaignHero view={view} />
      <TranslationNote text={campaign} href={`/campaigns/${campaign.id}`} />
      <CampaignText content={view} heading="h2" verification={campaign.verification[locale] ?? ""} />
      <CampaignUpdates campaignId={campaign.id} fixture={shownUpdates(campaign.updates, locale)} />
      <ReportCampaign campaignId={campaign.id} />
    </>
  );
}
