import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DemoQueue } from "../../../../components/moderation/DemoQueue";
import type { Locale } from "../../../../i18n/routing";
import { sendDonorAway } from "../../../../lib/donorAway";
import { demoQueue } from "../../../../lib/moderationDemo";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: `${t("Moderation.title")} (${t("Shelter.demoLabel")}) – ${t("Metadata.title")}`,
  };
}

/**
 * "Try as the moderator" (#3112): the review queue with four fixed demo items, without login. The API gives no queue
 * data: the page only reads the role of a session, because a donor goes to "My animals" (B-119). A reload starts again
 * with the four items.
 */
export default async function ModerationDemoPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  await sendDonorAway(locale);
  const t = await getTranslations();
  const demo = await getTranslations("ModerationDemo");
  return (
    <Page className="moderation-page">
      <h1>{t("Moderation.title")}</h1>
      <p className="demo-label">{t("Shelter.demoLabel")}</p>
      <p>{demo("intro")}</p>
      <DemoQueue initial={demoQueue(demo, locale as Locale)} />
    </Page>
  );
}
