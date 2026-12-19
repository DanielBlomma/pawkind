import { getTranslations } from "next-intl/server";

import { Link } from "../../i18n/navigation";
import type { Kind } from "../../lib/moderation";
import { fetchHistory } from "../../lib/moderationApi";
import { sessionAccount } from "../../lib/session";
import { LogOut } from "../login/LogOut";
import { HistoryList } from "./HistoryList";
import { LoadError } from "./LoadError";
import { NoAccess } from "./NoAccess";

/** The audit history of one shelter or campaign for the moderator, newest first (B-26). */
export async function HistoryPage({ kind, id }: { kind: Kind; id: string }) {
  const account = await sessionAccount();
  const t = await getTranslations("Moderation");
  const error = <LoadError text="Moderation.historyError" href={`/moderation/${kind}s/${encodeURIComponent(id)}`} />;
  // Without an answer of the API, the page cannot know the role: an error state, not the login.
  if (account === "unavailable") {
    return (
      <>
        <h1>{t("historyTitle")}</h1>
        {error}
      </>
    );
  }
  if (account?.role !== "moderator") return <NoAccess email={account?.email} />;
  const history = await fetchHistory(kind, id);
  return (
    <>
      <h1>{t("historyTitle")}</h1>
      <p className="moderation-target">{t(`historyOf.${kind}`, { id })}</p>
      <LogOut email={account.email} />
      {history === null && error}
      {history === "not-found" && <p>{t("historyNotFound")}</p>}
      {Array.isArray(history) && <HistoryList entries={history} />}
      <p>
        <Link href="/moderation" className="pk-link draft-link">
          {t("backToQueue")}
        </Link>
      </p>
    </>
  );
}
