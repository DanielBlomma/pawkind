import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import type { MyAnimals } from "../../lib/myAnimals";
import { LogOut } from "../login/LogOut";
import { LoadError } from "../moderation/LoadError";
import { AnimalList } from "./AnimalList";
import { DonationList } from "./DonationList";

/** The state of the page: no answer of the API, no login, or the data of the logged-in donor (null: the read failed). */
export type MyAnimalsState = "unavailable" | "login" | { email: string; data: MyAnimals | null };

/** The page "My animals" of a donor account (B-119, #3113). Only the data of the logged-in donor. */
export function MyAnimalsView({ state }: { state: MyAnimalsState }) {
  const t = useTranslations();
  const title = <h1>{t("Nav.myAnimals")}</h1>;
  if (state === "unavailable") return <>{title}<LoadError text="Donor.loadError" href="/my-animals" /></>;
  if (state === "login") {
    return (
      <>
        {title}
        <p>{t("Donor.loginNeeded")}</p>
        <p>
          <Link href="/shelters/login" className="pk-button pk-button--primary">
            {t("Donor.logIn")}
          </Link>
        </p>
      </>
    );
  }
  const { email, data } = state;
  const empty = data && data.donations.length === 0 && data.campaigns.length === 0;
  return (
    <>
      {title}
      <LogOut email={email} toDiscover />
      <p>{t("Donor.intro")}</p>
      {!data && <LoadError text="Donor.loadError" href="/my-animals" />}
      {empty && (
        <>
          <p>{t("Donor.empty")}</p>
          <p>
            <Link href="/" className="pk-button pk-button--primary">
              {t("Donor.emptyLink")}
            </Link>
          </p>
        </>
      )}
      {data && data.campaigns.length > 0 && <AnimalList campaigns={data.campaigns} />}
      {data && data.donations.length > 0 && <DonationList donations={data.donations} />}
    </>
  );
}
