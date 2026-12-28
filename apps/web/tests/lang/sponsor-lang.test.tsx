import { within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { resetEachTest } from "../sponsorship/router";
import { cardsOf } from "./sponsorCards";
import { kikiText, sponsorViews } from "./sponsorViews";

vi.mock("next/navigation", async (importOriginal) => (await import("../sponsorship/router")).mockNavigation(importOriginal));
const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");
resetEachTest();

describe.each([
  { page: "ms", language: "en" },
  { page: "en", language: "ms" },
] as const)("on /$page/sponsors, a campaign with only a text in $language", ({ page, language }) => {
  const { name, purpose } = kikiText[language];
  const open = () => {
    renderIn(page, <SponsorDiscoveryPage initial={sponsorViews(language)} />);
    return cardsOf(page, name);
  };

  test("the name in the full list has the lang", () => {
    expect(within(open().full).getByText(name).getAttribute("lang")).toBe(language);
  });

  test("the purpose in the full list has the lang", () => {
    expect(within(open().full).getByText(purpose).getAttribute("lang")).toBe(language);
  });

  test("the heading of the recommendation has the lang", () => {
    expect(within(open().recommended).getByRole("heading", { name }).getAttribute("lang")).toBe(language);
  });

  test("the hidden name in the button has the lang", () => {
    const button = within(open().recommended).getByRole("button");
    expect(within(button).getByText(name).getAttribute("lang")).toBe(language);
  });

  test("the other words have no lang", () => {
    open();
    const marked = [...document.body.querySelectorAll("[lang]")].map((part) => part.textContent);
    // The heading and the button of the recommendation, then the full list.
    expect(marked).toEqual([name, name, name, purpose]);
  });
});
