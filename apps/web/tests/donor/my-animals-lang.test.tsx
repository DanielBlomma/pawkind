import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { MyAnimalsView } from "../../components/donor/MyAnimalsView";
import { renderIn } from "../helpers/renderIn";
import { langData } from "./myAnimalsLangData";

vi.mock("../../lib/login", () => ({ logOut: Object.assign(vi.fn(), { bind: vi.fn() }) }));
afterEach(cleanup);

const show = (locale: "en" | "ms") =>
  renderIn(locale, <MyAnimalsView state={{ email: "d@x.org", data: langData }} />);
/** The lang of the link with this name in the list with this title. */
const langIn = (list: string, name: string) => {
  const section = document.getElementById(list)!.closest("section")!;
  return within(section).getByRole("link", { name }).getAttribute("lang");
};

for (const list of ["donor-animals", "donor-donations"]) {
  test(`${list}: a name with only an en text has lang en on /ms, and no lang on /en`, () => {
    show("ms");
    expect(langIn(list, "Only en")).toBe("en");
    cleanup();
    show("en");
    expect(langIn(list, "Only en")).toBeNull();
  });

  test(`${list}: a name with only an ms text has lang ms on /en, and no lang on /ms`, () => {
    show("en");
    expect(langIn(list, "Only ms")).toBe("ms");
    cleanup();
    show("ms");
    expect(langIn(list, "Only ms")).toBeNull();
  });

  test.each(["en", "ms"] as const)(`${list}: a demo name and a translated name have no lang on /%s`, (locale) => {
    show(locale);
    for (const name of ["Demo", "From en,", "From ms,"]) expect(langIn(list, `${name} ${locale}`)).toBeNull();
  });
}

test.each(["en", "ms"] as const)("/%s: a donation to a rejected campaign shows its name with no lang", (locale) => {
  show(locale);
  expect(langIn("donor-donations", "Rejected")).toBeNull();
});

test("the update text keeps its own lang", () => {
  show("en");
  expect(screen.getByText("Kiki sudah sihat.").closest("[lang]")?.getAttribute("lang")).toBe("ms");
});
