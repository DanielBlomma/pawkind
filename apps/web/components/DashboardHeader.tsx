import { useTranslations } from "next-intl";

import type { Location } from "../lib/campaigns";
import { DemoReset } from "./demo/DemoReset";
import { LogOut } from "./login/LogOut";
import type { Review } from "../lib/dashboardScope";
import { ReviewStatus } from "./login/ReviewStatus";

/** A shelter of the demo data has a location. A shelter of a sign-up has only its name (B-62). */
export type DashboardShelter = { name: string; location?: Location };

/** review is only for the own shelter of a member. The demo shelter has no review status. */
type Props = { shelter: DashboardShelter; email?: string; review?: Review };

/** The heading of the dashboard: the shelter, the login or the demo note and Reset demo, and the own review status. */
export function DashboardHeader({ shelter, email, review }: Props) {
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
      {!email && <DemoReset />}
      {review && <ReviewStatus review={review} />}
    </>
  );
}
