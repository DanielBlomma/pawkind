import { useTranslations } from "next-intl";

/**
 * The text label of a campaign when the adoption-wait model predicts a long wait (B-71). It is text with a border, so
 * it never shows by colour alone (#2126). It only gives extra visibility: it never hides or moves a campaign.
 */
export function ExtraHelpLabel({ show }: { show?: boolean }) {
  const t = useTranslations("Campaign");
  return show ? <p className="extra-help-label">{t("needsExtraHelp")}</p> : null;
}
