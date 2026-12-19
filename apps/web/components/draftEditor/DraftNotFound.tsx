import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { useDashboard } from "../DashboardContext";

/** An unknown id, or a draft of another tab: the demo keeps new campaigns only in this tab (#2302). api: B-22. */
export function DraftNotFound() {
  const t = useTranslations("DraftEditor");
  const ownT = useTranslations("OwnCampaign");
  const { href, api } = useDashboard();
  return (
    <>
      <h1>{t("notFoundTitle")}</h1>
      <p>{api ? ownT("notFoundText") : t("notFoundText")}</p>
      <p>
        <Link href={href} className="pk-link draft-link">
          {t("backToDashboard")}
        </Link>
      </p>
    </>
  );
}
