import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { useDashboard } from "../DashboardContext";

/** An unknown id, or a draft of another tab: the demo keeps new campaigns only in this tab (#2302). own: of the API. */
export function DraftNotFound({ own = false }: { own?: boolean }) {
  const t = useTranslations("DraftEditor");
  const ownT = useTranslations("OwnCampaign");
  return (
    <>
      <h1>{t("notFoundTitle")}</h1>
      <p>{own ? ownT("notFoundText") : t("notFoundText")}</p>
      <p>
        <Link href={useDashboard().href} className="pk-link draft-link">
          {t("backToDashboard")}
        </Link>
      </p>
    </>
  );
}
