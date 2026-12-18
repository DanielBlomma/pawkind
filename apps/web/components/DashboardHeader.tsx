import { useTranslations } from "next-intl";

import type { Location } from "../lib/campaigns";
import { LogOut } from "./login/LogOut";
import { WaitingForReview } from "./login/WaitingForReview";

/** A shelter of the demo data has a location. A shelter of a sign-up has only its name (B-62). */
export type DashboardShelter = { name: string; location?: Location };

type Props = { shelter: DashboardShelter; email?: string; canPublish: boolean };

/** The heading of the dashboard: the shelter, the login or the demo note, and the review status of a new shelter. */
export function DashboardHeader({ shelter, email, canPublish }: Props) {
  const t = useTranslations();
  const { name, location } = shelter;
  return (
    <>
      <h1>{t("Shelter.title")}</h1>
      <p className="shelter-name">
        {location ? t("Shelter.shelterAt", { shelter: name, location: t(`Locations.${location}`) }) : name}{" "}
        {!email && <span className="demo-label">{t("Shelter.demoLabel")}</span>}
      </p>
      {email ? <LogOut email={email} /> : <p>{t("Shelter.noLogin")}</p>}
      {!canPublish && <WaitingForReview />}
    </>
  );
}
