import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { logOut } from "../../lib/login";

/**
 * Who is logged in, and Log out. The form posts to the server action, so it also works before hydration. A donor goes
 * to Discover after the logout (B-119).
 */
export function LogOut({ email, toDiscover }: { email?: string; toDiscover?: boolean }) {
  const t = useTranslations("Shelter");
  return (
    <form action={toDiscover ? logOut.bind(null, true) : logOut} className="shelter-account">
      {email && <p>{t("loggedInAs", { email })}</p>}
      <Button type="submit" variant="secondary">
        {t("logOut")}
      </Button>
    </form>
  );
}
