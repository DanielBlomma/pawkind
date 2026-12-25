import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { Person } from "../../lib/shelterPage/types";
import { PersonCard } from "./PersonCard";

/** The team section. The edit mode gives its own cards and the Add button as children. */
export function TeamSection({ intro, children }: { intro?: ReactNode; children: ReactNode }) {
  const t = useTranslations("ShelterPage");
  return (
    <section id="team" className="pk-dark shelter-section shelter-team" aria-labelledby="shelter-team">
      <div className="shelter-inner">
        <p className="shelter-chapter">{t("teamEyebrow")}</p>
        <h2 id="shelter-team" className="shelter-h2">
          {t("teamTitle")}
        </h2>
        {intro}
        {children}
      </div>
    </section>
  );
}

/** The public team of the shelter (its id): only the persons who agree to be shown (the API gives no other). */
export function ShelterTeam({ shelter, team }: { shelter: string; team: Person[] }) {
  const t = useTranslations("ShelterPage");
  if (team.length === 0) return <TeamSection intro={<p className="shelter-empty">{t("noTeam")}</p>}>{null}</TeamSection>;
  return (
    <TeamSection>
      <ul className="team-grid">
        {team.map((person) => (
          <PersonCard key={person.id} person={person} href={`/shelter/${encodeURIComponent(shelter)}#team`} />
        ))}
      </ul>
    </TeamSection>
  );
}
