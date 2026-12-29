import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { MapEntry } from "../../components/discover/MapEntry";
import { renderIn } from "../helpers/renderIn";
import { cases } from "./nameViews";

afterEach(cleanup);

// WCAG 3.1.2: only a name in the other language than the page has a lang.
test.each(cases)("in the $locale map list, the name of a campaign ($kind) has lang $lang", ({ locale, view, name, lang }) => {
  renderIn(locale, <ul><MapEntry view={view} /></ul>);
  const title = screen.getByText(name);
  expect(title.className).toBe("map-entry-title");
  expect(title.getAttribute("lang")).toBe(lang);
  expect(document.querySelectorAll("[lang]")).toHaveLength(lang ? 1 : 0);
});
