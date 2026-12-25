import { expect, test } from "vitest";

import { editorPage } from "../../lib/shelterPage/editorPage";
import { savedPerson } from "../../lib/shelterPage/savedTexts";
import { pageIn, personIn } from "./shelter";

const card = { ...personIn("en", false), locale: null };
const page = editorPage(pageIn("en", false, [card]));
const { name, role, text, consent } = card;
const localeAfter = (saved: object) => savedPerson("p1", { name, role, text, consent, ...saved }, "ms")(page).team[0].locale;

// Buddy finding: only a new role or text of a demo card gets the page language.
test("a demo card with no known language gets one only from a changed role or text", () => {
  expect(localeAfter({ name: "Siti" })).toBeNull();
  expect(localeAfter({ consent: false })).toBeNull();
  expect(localeAfter({ role: "Sukarelawan" })).toBe("ms");
  expect(localeAfter({ text: "Aina membawa anjing." })).toBe("ms");
});

test("the language of the API answer applies, also when it is null", () => {
  expect(localeAfter({ role: "Sukarelawan", locale: null })).toBeNull();
  expect(localeAfter({ locale: "en" })).toBe("en");
});
