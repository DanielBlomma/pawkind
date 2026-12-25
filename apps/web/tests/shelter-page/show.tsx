import { screen } from "@testing-library/react";

import { ShelterTeam } from "../../components/shelterPage/ShelterTeam";
import { ShelterView } from "../../components/shelterPage/ShelterView";
import type { ShelterPageData } from "../../lib/shelterPage/types";
import { renderIn } from "../new-campaign/helpers";
import { aboutTexts, cardTexts } from "./shelter";

/** The public shelter page, as a visitor gets it. */
export const show = (locale: "en" | "ms", page: ShelterPageData) =>
  renderIn(locale, <ShelterView head={page} views={[]} team={<ShelterTeam shelter={page.id} team={page.team} />} />);

export const notes = () => [...document.querySelectorAll(".campaign-translation")].map((note) => note.textContent);
/** The lang attribute of each text on the page. */
export const langs = (texts: string[]) => texts.map((text) => screen.getByText(text).getAttribute("lang"));
/** The about text, the role and the card text in this language. */
export const shownIn = (locale: "en" | "ms") => [aboutTexts[locale], cardTexts[locale].role, cardTexts[locale].text];
