import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";

/** The bar of the edit mode (artifact TeamEdit.dc.html): what to do, the demo note and the links. */
export function EditBar({ id, name, demo }: { id: string; name: string; demo: boolean }) {
  const t = useTranslations("ShelterEdit");
  return (
    <div className="pk-dark edit-bar">
      <p className="edit-bar-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
        </svg>
        {t("bar", { name })}
      </p>
      <p>{t("barHelp")}</p>
      {demo && <p>{t("demoNote")}</p>}
      <p className="edit-bar-links">
        <Link href={`/shelter/${encodeURIComponent(id)}`}>{t("viewAsVisitor")}</Link>
        <Link href={demo ? "/shelters/demo" : "/shelters"}>{t("backToDashboard")}</Link>
      </p>
    </div>
  );
}
