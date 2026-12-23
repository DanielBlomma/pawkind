import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { LogOut } from "../../../components/login/LogOut";
import { LoadError } from "../../../components/moderation/LoadError";
import { NoAccess } from "../../../components/moderation/NoAccess";
import { ReviewQueue } from "../../../components/moderation/ReviewQueue";
import { fetchQueue } from "../../../lib/moderationApi";
import { sessionAccount } from "../../../lib/session";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Moderation.title")} – ${t("Metadata.title")}` };
}

/**
 * The review queue of the moderator (B-26). Only the moderator gets queue data: the page asks the API only with the
 * session of the moderator, and the API also checks the role.
 */
export default async function ModerationPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const account = await sessionAccount();
  const t = await getTranslations("Moderation");
  const error = <LoadError text="Moderation.loadError" href="/moderation" />;
  // Without an answer of the API, the page cannot know the role: an error state, not the login.
  if (account === "unavailable") {
    return (
      <Page className="moderation-page">
        <h1>{t("title")}</h1>
        {error}
      </Page>
    );
  }
  if (account?.role !== "moderator") {
    return (
      <Page className="moderation-page">
        <NoAccess email={account?.email} />
      </Page>
    );
  }
  const queue = await fetchQueue();
  return (
    <Page className="moderation-page">
      <h1>{t("title")}</h1>
      <LogOut email={account.email} />
      <p>{t("intro")}</p>
      {queue ? <ReviewQueue initial={queue} /> : error}
    </Page>
  );
}
