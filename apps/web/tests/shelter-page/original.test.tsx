import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { AboutText } from "../../components/shelterPage/AboutText";
import { ShelterTeam } from "../../components/shelterPage/ShelterTeam";
import { messages, renderIn } from "../new-campaign/helpers";
import { aboutTexts, cardTexts, pageIn, personIn } from "./shelter";

afterEach(cleanup);
const notes = () => document.querySelectorAll(".campaign-translation").length;

test.each(["en", "ms"] as const)("the %s page of a text in the same language shows the original with no note", (locale) => {
  renderIn(locale, <AboutText page={pageIn(locale, true)} />);
  renderIn(locale, <ShelterTeam shelter="s" team={[personIn(locale, true)]} />);
  for (const text of [aboutTexts[locale], cardTexts[locale].role, cardTexts[locale].text])
    expect(screen.getByText(text).getAttribute("lang")).toBeNull();
  expect(notes()).toBe(0);
});

test("a text with no known language has no note and no lang", () => {
  renderIn("ms", <AboutText page={{ ...pageIn("en", false), about_locale: null }} />);
  renderIn("ms", <ShelterTeam shelter="s" team={[{ ...personIn("en", false), locale: null }]} />);
  expect(screen.getByText(aboutTexts.en).getAttribute("lang")).toBeNull();
  expect(screen.getByText("Volunteer").getAttribute("lang")).toBeNull();
  expect(notes()).toBe(0);
});

test("a shelter with no about text shows no text and no note", () => {
  const { container } = renderIn("ms", <AboutText page={{ ...pageIn("en", false), about: null, about_locale: null }} />);
  expect(container.childElementCount).toBe(0);
});

test("each team card has the note of its own texts", () => {
  const team = [personIn("en", true), { ...personIn("en", false), id: "p2" }, { ...personIn("ms", true), id: "p3" }];
  renderIn("ms", <ShelterTeam shelter="s" team={team} />);
  const t = messages.ms.Campaign;
  const [translated, original, own] = screen.getAllByRole("listitem").map((card) => within(card));
  expect(translated.getByText(t.translated.replace("{language}", "English"))).toBeDefined();
  expect(original.getByText(t.originalOnly.replace("{language}", "English"))).toBeDefined();
  expect(own.queryByText(/English/)).toBeNull();
});
