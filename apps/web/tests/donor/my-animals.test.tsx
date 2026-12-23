import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { MyAnimalsView } from "../../components/donor/MyAnimalsView";
import { renderIn, text } from "../helpers/renderIn";
import { data, locales } from "./myAnimalsData";

vi.mock("../../lib/login", () => ({ logOut: Object.assign(vi.fn(), { bind: vi.fn() }) }));
afterEach(cleanup);

test.each(locales)("$locale: the animals, the follow, the newest update and the donations", (c) => {
  renderIn(c.locale, <MyAnimalsView state={{ email: "d@x.org", data }} />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(c.title);
  const [milo, bella] = screen.getAllByRole("listitem").filter((item) => item.querySelector("h3"));
  expect(milo.querySelector("h3 a")?.getAttribute("href")).toBe(`/${c.locale}/campaigns/milo-vaccines`);
  expect(text(milo)).toContain(c.following);
  expect(text(milo)).toContain(c.update);
  expect(text(bella)).not.toContain(c.following);
  expect(text(bella)).toContain(c.noUpdate);
  const donation = document.querySelector("#donor-donations + ul > li")!;
  expect(text(donation)).toBe(c.donation);
});

test.each(locales)("$locale: the empty state, the error states and the login link", (c) => {
  renderIn(c.locale, <MyAnimalsView state={{ email: "d@x.org", data: { donations: [], campaigns: [] } }} />);
  expect(screen.getByText(c.empty)).toBeTruthy();
  cleanup();
  renderIn(c.locale, <MyAnimalsView state={{ email: "d@x.org", data: null }} />);
  expect(screen.getByRole("status").textContent).toBe(c.loadError);
  cleanup();
  renderIn(c.locale, <MyAnimalsView state="unavailable" />);
  expect(screen.getByRole("status").textContent).toBe(c.loadError);
  expect(screen.getByRole("link").getAttribute("href")).toBe(`/${c.locale}/my-animals`);
  cleanup();
  renderIn(c.locale, <MyAnimalsView state="login" />);
  expect(screen.getByRole("link", { name: c.logIn }).getAttribute("href")).toBe(`/${c.locale}/shelters/login`);
});
