import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { ShelterEditor } from "../../components/shelterPage/ShelterEditor";
import { field, messages, renderIn } from "../new-campaign/helpers";
import { pageIn } from "./shelter";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

const t = messages;
const open = (page: "en" | "ms") => (cleanup(), renderIn(page, <ShelterEditor initial={pageIn("en", false)} views={[]} demo />));
const lang = (label: string) => field(label).getAttribute("lang");
async function write(label: string, value: string) {
  fireEvent.change(field(label), { target: { value } });
  await act(async () => {
    fireEvent.blur(field(label));
  });
}

test("the demo about text keeps its language, and a new text after an empty one gets the page language", async () => {
  open("ms");
  await write(t.ms.ShelterEdit.about, "We help cats.");
  expect(lang(t.ms.ShelterEdit.about)).toBe("en");
  await write(t.ms.ShelterEdit.about, "");
  await write(t.ms.ShelterEdit.about, "Kami membantu kucing.");
  open("en");
  expect(lang(t.en.ShelterEdit.about)).toBe("ms");
});

test("a new demo card gets its language from its first save, also when the page language changed before it", async () => {
  open("en");
  fireEvent.click(screen.getByText(t.en.ShelterEdit.add));
  open("ms");
  expect(lang(t.ms.ShelterEdit.role)).toBe("ms");
  await write(t.ms.ShelterEdit.name, "Aina");
  await write(t.ms.ShelterEdit.role, "Sukarelawan");
  open("en");
  expect([lang(t.en.ShelterEdit.role), lang(t.en.ShelterEdit.text)]).toEqual(["ms", "ms"]);
});
