import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { ShelterEditor } from "../../components/shelterPage/ShelterEditor";
import { field, messages, renderIn } from "../new-campaign/helpers";
import { aboutTexts, cardTexts, pageIn, pairs, personIn } from "../shelter-page/shelter";
import { expectSpellCheck } from "./check";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

const labels = (page: "en" | "ms") => messages[page].ShelterEdit;

test.each(pairs)("a %s shelter in edit mode on the %s page: the original texts, with the spell check in their language", (source, page) => {
  renderIn(page, <ShelterEditor initial={pageIn(source, true, [personIn(source, true)])} views={[]} demo={false} />);
  const t = labels(page);
  for (const label of [t.about, t.role, t.text]) expectSpellCheck(label, source);
  expect([t.about, t.role, t.text].map((label) => field(label).value)).toEqual([aboutTexts[source], cardTexts[source].role, cardTexts[source].text]);
  // A name is not free text (#3296).
  expect([field(t.name).getAttribute("spellcheck"), field(t.name).getAttribute("lang")]).toEqual([null, null]);
});

test.each(["en", "ms"] as const)("texts with no language yet have the spell check in the %s page language", (page) => {
  const person = { ...personIn("en", false), role: "", text: "", locale: null };
  const initial = { ...pageIn("en", false, [person]), about: null, about_locale: null };
  renderIn(page, <ShelterEditor initial={initial} views={[]} demo />);
  const t = labels(page);
  for (const label of [t.about, t.role, t.text]) expectSpellCheck(label, page);
});
