import { getTranslations } from "next-intl/server";

import { Link } from "../../i18n/navigation";
import { fetchProvenance } from "../../lib/provenance";
import { sessionAccount } from "../../lib/session";
import { LoadError } from "../moderation/LoadError";
import { ProvenanceList } from "./ProvenanceList";

/**
 * The provenance of one campaign for a member of its shelter and for the moderator (B-32). Without login, and for a
 * campaign of another shelter or an unknown id (the API gives 404), the page shows only the no-access message. Without
 * an answer of the API, it shows an error state, not the login.
 */
export async function ProvenancePage({ id }: { id: string }) {
  const t = await getTranslations("Provenance");
  const account = await sessionAccount();
  const title = <h1>{t("title")}</h1>;
  const error = <LoadError text="Provenance.loadError" href={`/provenance/${encodeURIComponent(id)}`} />;
  const noAccess = <p>{t("noAccess")}</p>;
  if (account === "unavailable") return <>{title}{error}</>;
  if (account === null) {
    const logIn = <Link href="/shelters/login" className="pk-button pk-button--primary">{t("logIn")}</Link>;
    return <>{title}<div className="pk-card">{noAccess}<p>{logIn}</p></div></>;
  }
  if (account.role === "donor") return <>{title}{noAccess}</>;
  const result = await fetchProvenance(account, id);
  const moderator = account.role === "moderator";
  return (
    <>
      {title}
      {result === null && error}
      {result === "not-found" && noAccess}
      {Array.isArray(result) && <ProvenanceList entries={result} />}
      <p>
        <Link href={moderator ? "/moderation" : "/shelters"} className="pk-link draft-link">
          {t(moderator ? "backToQueue" : "backToDashboard")}
        </Link>
      </p>
    </>
  );
}
