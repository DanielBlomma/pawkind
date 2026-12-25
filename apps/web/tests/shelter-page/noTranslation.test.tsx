import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ShelterTeam } from "../../components/shelterPage/ShelterTeam";
import { messages, renderIn } from "../new-campaign/helpers";
import { pageIn, pairs, personIn } from "./shelter";
import { langs, notes, show, shownIn } from "./show";

afterEach(cleanup);

test.each(pairs)("a %s shelter with no translation on the %s page: the original with its lang and the note", (source, page) => {
  show(page, pageIn(source, false, [personIn(source, false)]));
  expect(langs(shownIn(source))).toEqual([source, source, source]);
  const note = messages[page].Campaign.originalOnly.replace("{language}", messages[page].Languages[source]);
  expect(notes()).toEqual([note, note]);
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
