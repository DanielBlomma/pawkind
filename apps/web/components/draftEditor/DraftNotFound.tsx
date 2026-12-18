import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { useDashboard } from "../DashboardContext";

/** An unknown id, or a draft of another tab: the demo keeps new campaigns only in this tab (#2302). */
export function DraftNotFound() {
  const t = useTranslations("DraftEditor");
  return (
    <>
      <h1>{t("notFoundTitle")}</h1>
      <p>{t("notFoundText")}</p>
      <p>
        <Link href={useDashboard().href} className="pk-link draft-link">
          {t("backToDashboard")}
        </Link>
      </p>
    </>
  );
}
