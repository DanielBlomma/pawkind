import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { MainNav } from "./MainNav";
import { PawMark } from "./PawMark";

/** The header of each page, ported from the artifact (docs/design/artifact): the brand, then the navigation. */
export function SiteHeader() {
  const t = useTranslations("Header");
  return (
    <header className="shell-header pk-dark">
      <Link href="/" className="shell-link shell-brand">
        <PawMark />
        <span className="shell-brand-name">{t("brand")}</span>
      </Link>
      <MainNav />
    </header>
  );
}
