import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { logOut } from "../../lib/login";

/** Who is logged in, and Log out. The form posts to the server action, so it also works before hydration. */
export function LogOut({ email }: { email?: string }) {
  const t = useTranslations("Shelter");
  return (
    <form action={logOut} className="shelter-account">
      {email && <p>{t("loggedInAs", { email })}</p>}
      <Button type="submit" variant="secondary">
        {t("logOut")}
      </Button>
    </form>
  );
}
