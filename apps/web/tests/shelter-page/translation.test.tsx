import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { messages } from "../new-campaign/helpers";
import { pageIn, pairs, personIn } from "./shelter";
import { langs, notes, show, shownIn } from "./show";

afterEach(cleanup);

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
