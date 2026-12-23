import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";

/** The bar of the edit mode (artifact TeamEdit.dc.html): what to do, the demo note and the links. */
export function EditBar({ id, name, demo }: { id: string; name: string; demo: boolean }) {
  const t = useTranslations("ShelterEdit");
  return (
    <div className="pk-dark edit-bar">
      <p className="edit-bar-title">{t("bar", { name })}</p>
      <p>{t("barHelp")}</p>
      {demo && <p>{t("demoNote")}</p>}
      <p className="edit-bar-links">
        <Link href={`/shelter/${encodeURIComponent(id)}`}>{t("viewAsVisitor")}</Link>
        <Link href={demo ? "/shelters/demo" : "/shelters"}>{t("backToDashboard")}</Link>
      </p>
    </div>
  );
}
