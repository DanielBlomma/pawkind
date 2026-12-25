"use client";

import { useLocale } from "next-intl";
import { useMemo } from "react";

import type { PublicView } from "../../lib/publicCampaign";
import { apiStore } from "../../lib/shelterPage/apiStore";
import { demoStore } from "../../lib/shelterPage/demoStore";
import type { ShelterPageData } from "../../lib/shelterPage/types";
import { useEditablePage } from "../../lib/shelterPage/useEditablePage";
import { useHydrated } from "../../lib/useHydrated";
import { AboutEditor } from "./AboutEditor";
import { EditBar } from "./EditBar";
import { PlaceSelect } from "./PlaceSelect";
import { ShelterPhotoInput } from "./ShelterPhotoInput";
import { ShelterTeam } from "./ShelterTeam";
import { ShelterView } from "./ShelterView";
import { TeamEditor } from "./TeamEditor";

type Props = { initial: ShelterPageData; views: PublicView[]; demo: boolean };

/**
 * The edit mode of the shelter page (#2749). The controls come after the hydration (#2413), when the demo has read
 * the page of the tab. Before it, the page shows as visitors see it.
 */
export function ShelterEditor({ initial, views, demo }: Props) {
  const hydrated = useHydrated();
  const { page, update } = useEditablePage(initial, demo);
  const locale = useLocale();
  const store = useMemo(() => (demo ? demoStore : apiStore(initial.id, locale)), [demo, initial.id, locale]);
  const bar = <EditBar id={initial.id} name={initial.name} demo={demo} />;
  if (!hydrated) {
    const team = <ShelterTeam shelter={initial.id} team={initial.team.filter((person) => person.consent)} />;
    return <>{bar}<ShelterView head={initial} views={views} team={team} /></>;
  }
  const tools = { store, update };
  const slots = {
    photo: <ShelterPhotoInput {...tools} />,
    place: <PlaceSelect place={page.place} {...tools} />,
    about: <AboutEditor page={page} {...tools} />,
  };
  const team = <TeamEditor team={page.team} {...tools} />;
  return <>{bar}<ShelterView head={page} views={views} slots={slots} team={team} /></>;
}
