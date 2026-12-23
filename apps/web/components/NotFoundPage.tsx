import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";

/** The page for an unknown address, with a link to Discover (GOV.UK "Page not found" pattern). */
export function NotFoundPage() {
  const t = useTranslations("NotFound");
  return (
    <>
      <h1>{t("title")}</h1>
      <div className="pk-card">
        <p>{t("text")}</p>
        <p>
          <Link href="/" className="pk-link">
            {t("link")}
          </Link>
        </p>
      </div>
    </>
  );
}
