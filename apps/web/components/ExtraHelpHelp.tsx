import { useTranslations } from "next-intl";

/** The part of the help page that explains the label "Needs extra help" (B-71). All text comes from the message files. */
export function ExtraHelpHelp() {
  const t = useTranslations("Help");
  return (
    <>
      <h2>{t("extraHelpTitle")}</h2>
      <p>{t("extraHelpText")}</p>
    </>
  );
}
