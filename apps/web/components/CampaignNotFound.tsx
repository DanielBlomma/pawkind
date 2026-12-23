import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";

/** The page for an unknown campaign id, with a link to the browse page (GOV.UK "Page not found" pattern). */
export function CampaignNotFound() {
  const t = useTranslations("Campaign");
  return (
    <>
      <h1>{t("notFoundTitle")}</h1>
      <div className="pk-card">
        <p>{t("notFoundText")}</p>
        <p>
          <Link href="/" className="pk-link campaign-text-link">
            {t("notFoundLink")}
          </Link>
        </p>
      </div>
    </>
  );
}
