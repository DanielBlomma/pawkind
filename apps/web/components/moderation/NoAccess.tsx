import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { LogOut } from "../login/LogOut";

/** The page for a visitor without login or a shelter member: no queue data, only why and how to log in (B-26). */
export function NoAccess({ email }: { email?: string }) {
  const t = useTranslations("Moderation");
  return (
    <>
      <h1>{t("title")}</h1>
      <div className="pk-card">
        <p>{t(email ? "notModerator" : "loginNeeded")}</p>
        {email ? (
          <LogOut email={email} />
        ) : (
          <p>
            <Link href="/shelters/login" className="pk-button pk-button--primary">
              {t("logIn")}
            </Link>
          </p>
        )}
      </div>
    </>
  );
}
