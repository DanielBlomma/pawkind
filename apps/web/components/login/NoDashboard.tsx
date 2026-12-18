import { useTranslations } from "next-intl";

import { LogOut } from "./LogOut";

/** An account without a shelter of the demo data, for example the moderator. */
export function NoDashboard({ email }: { email: string }) {
  const t = useTranslations();
  return (
    <>
      <h1>{t("Nav.shelters")}</h1>
      <p>{t("Shelter.noDashboard")}</p>
      <LogOut email={email} />
    </>
  );
}
