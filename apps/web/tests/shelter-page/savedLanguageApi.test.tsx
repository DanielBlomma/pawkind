import { cleanup } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { ShelterEditor } from "../../components/shelterPage/ShelterEditor";
import { messages, renderIn } from "../new-campaign/helpers";
import { lang, write } from "./editing";
import { pageIn, personIn } from "./shelter";

afterEach(() => (cleanup(), vi.unstubAllGlobals()));

const t = messages.en.ShelterEdit;
/** A member edits the page on /en, and the API answers each save with this body. */
function openMember(page: ReturnType<typeof pageIn>, body: object) {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(body)));
  renderIn("en", <ShelterEditor initial={page} views={[]} demo={false} />);
}

// Buddy finding: another member can change the saved language before this save, so the answer of the API decides.
test("the about text of a member gets the language of the API answer", async () => {
  openMember({ ...pageIn("en", false), about: null, about_locale: null }, { about: "Kami", about_locale: "ms" });
  expect(lang(t.about)).toBe("en");
  await write(t.about, "Kami");
  expect(lang(t.about)).toBe("ms");
});

test("a cleared about text of a member has no language, so its field gets the page language", async () => {
  openMember(pageIn("ms", false), { about: null, about_locale: null });
  expect(lang(t.about)).toBe("ms");
  await write(t.about, "");
  expect(lang(t.about)).toBe("en");
});

test("a team card of a member gets the language of the API answer", async () => {
  const saved = { ...personIn("en", false), role: "Sukarelawan", locale: "ms" };
  openMember(pageIn("en", false, [personIn("en", false)]), saved);
  await write(t.role, "Sukarelawan");
  expect([lang(t.role), lang(t.text)]).toEqual(["ms", "ms"]);
});
