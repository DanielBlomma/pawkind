import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { Dashboard } from "../../lib/dashboardScope";

/**
 * "Edit your public page" (#2749): the page of the shelter in edit mode. An approved own shelter edits in the API,
 * the demo shelter in the tab. A shelter that is not approved has no public page, so it gets no link.
 */
export function EditPageLink({ dashboard }: { dashboard: Dashboard }) {
  const t = useTranslations("Shelter");
  const demo = dashboard.href === "/shelters/demo";
  if (!demo && !dashboard.api) return null;
  const href = `/shelter/${encodeURIComponent(dashboard.shelterId)}?edit=${demo ? "demo" : "1"}`;
  return (
    <p>
      <Link href={href} className="pk-link dashboard-edit-link">
        {t("editPage")}
      </Link>
    </p>
  );
}
