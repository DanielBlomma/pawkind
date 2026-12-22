import { useTranslations } from "next-intl";

import { MainNav } from "./MainNav";
import { PawMark } from "./PawMark";
import { ShellLink } from "./ShellLink";

/** The header of each page, ported from the artifact (docs/design/artifact): the brand, then the navigation. */
export function SiteHeader({ donor }: { donor: boolean }) {
  const t = useTranslations("Header");
  return (
    <header className="shell-header pk-dark">
      <ShellLink href="/" className="shell-link shell-brand">
        <PawMark />
        <span className="shell-brand-name">{t("brand")}</span>
      </ShellLink>
      <MainNav donor={donor} />
    </header>
  );
}
