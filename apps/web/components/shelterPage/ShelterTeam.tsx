import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { Person } from "../../lib/shelterPage/types";
import { PagePhoto } from "./PagePhoto";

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

/** The public team: only the persons who agree to be shown (the API gives no other). */
export function ShelterTeam({ team }: { team: Person[] }) {
  const t = useTranslations("ShelterPage");
  if (team.length === 0) return <TeamSection intro={<p className="shelter-empty">{t("noTeam")}</p>}>{null}</TeamSection>;
  return (
    <TeamSection>
      <ul className="team-grid">
        {team.map((person) => (
          <li key={person.id} className="team-card">
            <div className="team-photo">{person.photo && <PagePhoto photo={person.photo} name={person.name} demo={person.demo} />}</div>
            <p className="team-role">{person.role}</p>
            <h3 className="team-name">{person.name}</h3>
            {person.text && <p className="team-text">{person.text}</p>}
            {person.demo && !person.photo && <p className="demo-tag">{t("demoLabel")}</p>}
          </li>
        ))}
      </ul>
    </TeamSection>
  );
}
