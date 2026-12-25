import { setRequestLocale } from "next-intl/server";

import { NotFoundPage } from "../../../../components/NotFoundPage";
import { ShelterEditor } from "../../../../components/shelterPage/ShelterEditor";
import { ShelterPageError } from "../../../../components/shelterPage/ShelterPageError";
import { ShelterTeam } from "../../../../components/shelterPage/ShelterTeam";
import { ShelterView } from "../../../../components/shelterPage/ShelterView";
import { currentAccount, sessionHeaders } from "../../../../lib/session";
import { editMode } from "../../../../lib/shelterPage/editMode";
import { labelled } from "../../../../lib/shelterPage/labelled";
import { shelterMetadata } from "../../../../lib/shelterPage/metadata";
import { fetchOwnShelterPage, fetchShelterPage } from "../../../../lib/shelterPage/read";

type Props = {
  params: Promise<{ locale: string; shelter: string }>;
  searchParams: Promise<{ edit?: string | string[] }>;
};

export function generateMetadata({ params }: Props) {
  return shelterMetadata(params);
}

/** The page of an approved shelter (B-75), else the 404 page (proxy). ?edit: the edit mode (editMode.ts). */
export default async function ShelterPage({ params, searchParams }: Props) {
  const { locale, shelter } = await params;
  setRequestLocale(locale);
  const { edit } = await searchParams;
  const page = await fetchShelterPage(shelter);
  if (page === null) return <ShelterPageError />;
  if (page === "not-found") return <NotFoundPage />;
  const views = labelled(page.campaigns);
  const mode = edit ? editMode(edit, shelter, await currentAccount()) : null;
  if (!mode) return <ShelterView head={page} views={views} team={<ShelterTeam shelter={page.id} team={page.team} />} />;
  const own = mode === "api" ? await fetchOwnShelterPage(shelter, await sessionHeaders()) : page;
  if (own === null || own === "not-found") return <ShelterPageError />;
  return <ShelterEditor initial={own} views={views} demo={mode === "demo"} />;
}
