import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { LogOut } from "../../../components/login/LogOut";
import { LoadError } from "../../../components/moderation/LoadError";
import { NoAccess } from "../../../components/moderation/NoAccess";
import { ReviewQueue } from "../../../components/moderation/ReviewQueue";
import { fetchQueue } from "../../../lib/moderationApi";
import { currentAccount } from "../../../lib/session";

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
  const account = await currentAccount();
  if (account?.role !== "moderator") return <NoAccess email={account?.email} />;
  const queue = await fetchQueue();
  const t = await getTranslations("Moderation");
  return (
    <>
      <h1>{t("title")}</h1>
      <LogOut email={account.email} />
      <p>{t("intro")}</p>
      {queue ? <ReviewQueue initial={queue} /> : <LoadError text="loadError" href="/moderation" />}
    </>
  );
}
