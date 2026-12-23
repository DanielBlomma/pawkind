import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";

/** "For shelters" without login: Sign up, Log in, the demo shelter or the demo queue of the moderator (#2595, #3112). */
export function ShelterStart() {
  const t = useTranslations();
  return (
    <>
      <h1>{t("Nav.shelters")}</h1>
      <div className="pk-card">
        <p>{t("ShelterStart.intro")}</p>
        <p className="shelter-start-actions">
          <Link href="/shelters/signup" className="pk-button pk-button--primary">
            {t("ShelterStart.signUp")}
          </Link>
          <Link href="/shelters/login" className="pk-button pk-button--secondary">
            {t("ShelterStart.logIn")}
          </Link>
        </p>
      </div>
      <div className="pk-card">
        <p>{t("ShelterStart.demoText")}</p>
        <p className="shelter-start-actions">
          <Link href="/shelters/demo" className="pk-button pk-button--secondary">
            {t("ShelterStart.tryDemo")}
          </Link>
          <Link href="/moderation/demo" className="pk-button pk-button--secondary">
            {t("ShelterStart.tryModerator")}
          </Link>
        </p>
      </div>
    </>
  );
}
