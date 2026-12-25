import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ShelterTeam } from "../../components/shelterPage/ShelterTeam";
import { ShelterView } from "../../components/shelterPage/ShelterView";
import type { ShelterPageData } from "../../lib/shelterPage/types";
import { messages, renderIn } from "../new-campaign/helpers";
import { aboutTexts, cardTexts, pageIn, pairs, personIn } from "./shelter";

afterEach(cleanup);

const show = (locale: "en" | "ms", page: ShelterPageData) =>
  renderIn(locale, <ShelterView head={page} views={[]} team={<ShelterTeam shelter={page.id} team={page.team} />} />);
const notes = () => [...document.querySelectorAll(".campaign-translation")].map((note) => note.textContent);
const langs = (texts: string[]) => texts.map((text) => screen.getByText(text).getAttribute("lang"));
const shownIn = (locale: "en" | "ms") => [aboutTexts[locale], cardTexts[locale].role, cardTexts[locale].text];

test.each(pairs)("a %s shelter on the %s page: the translation, and each note links to the original", (source, page) => {
  show(page, pageIn(source, true, [personIn(source, true)]));
  const t = messages[page];
  const fill = (text: string) => text.replace("{language}", t.Languages[source]);
  expect(langs(shownIn(page))).toEqual([null, null, null]);
  for (const text of shownIn(source)) expect(screen.queryByText(text)).toBeNull();
  const note = `${fill(t.Campaign.translated)} ${fill(t.Campaign.showOriginal)}`;
  expect(notes()).toEqual([note, note]);
  const links = screen.getAllByRole("link", { name: fill(t.Campaign.showOriginal) });
  const target = `/${source}/shelter/happy-paws`;
  expect(links.map((link) => link.getAttribute("href"))).toEqual([target, `${target}#team`]);
  expect(links.map((link) => link.getAttribute("hreflang"))).toEqual([source, source]);
  expect(screen.getByRole("heading", { name: "Aina" }).getAttribute("lang")).toBeNull();
});

test.each(pairs)("a %s shelter with no translation on the %s page: the original with its lang and the note", (source, page) => {
  show(page, pageIn(source, false, [personIn(source, false)]));
  expect(langs(shownIn(source))).toEqual([source, source, source]);
  const note = messages[page].Campaign.originalOnly.replace("{language}", messages[page].Languages[source]);
  expect(notes()).toEqual([note, note]);
});
