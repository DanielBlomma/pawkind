import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";

/** "For shelters" without login: Sign up, Log in, or the demo shelter without an account (#2595). */
export function ShelterStart() {
  const t = useTranslations();
  return (
    <>
      <h1>{t("Nav.shelters")}</h1>
      <p>{t("ShelterStart.intro")}</p>
      <p className="shelter-start-actions">
        <Link href="/shelters/signup" className="pk-button pk-button--primary">
          {t("ShelterStart.signUp")}
        </Link>
        <Link href="/shelters/login" className="pk-button pk-button--secondary">
          {t("ShelterStart.logIn")}
        </Link>
      </p>
      <p>{t("ShelterStart.demoText")}</p>
      <p>
        <Link href="/shelters/demo" className="pk-button pk-button--secondary">
          {t("ShelterStart.tryDemo")}
        </Link>
      </p>
    </>
  );
}
