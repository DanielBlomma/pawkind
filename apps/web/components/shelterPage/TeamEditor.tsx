"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { newPerson, type EditorPerson, type Update } from "../../lib/shelterPage/editorPage";
import type { PageStore } from "../../lib/shelterPage/store";
import { PersonEditor } from "./PersonEditor";
import { TeamSection } from "./ShelterTeam";

type Props = { team: EditorPerson[]; store: PageStore; update: Update };

/** The team in place: each card, and the Add button for a new card. The focus goes to the name of a new card. */
export function TeamEditor({ team, store, update }: Props) {
  const t = useTranslations("ShelterEdit");
  const addButton = useRef<HTMLButtonElement>(null);
  const [added, setAdded] = useState<string | null>(null);
  useEffect(() => {
    if (added) document.getElementById(`person-${added}-name`)?.focus();
  }, [added]);
  const add = () => {
    const person = newPerson();
    if (update((page) => ({ ...page, team: [...page.team, person] }))) setAdded(person.key);
  };
  return (
    <TeamSection>
      <ul className="team-grid">
        {team.map((person) => (
          <PersonEditor
            key={person.key}
            person={person}
            store={store}
            update={update}
            onRemoved={() => addButton.current?.focus()}
          />
        ))}
        <li className="team-add-item">
          <button type="button" ref={addButton} className="team-add" onClick={add}>
            <span className="team-add-icon" aria-hidden="true">
              +
            </span>
            <span className="team-add-label">{t("add")}</span>
            <span className="team-add-help">{t("addHelp")}</span>
          </button>
        </li>
      </ul>
    </TeamSection>
  );
}
