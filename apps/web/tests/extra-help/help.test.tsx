import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, expect, test, vi } from "vitest";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";

vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));
const { default: Help } = await import("../../app/[locale]/help/page");

afterEach(cleanup);

const messages = { en, ms };
const keys = ["needsExtraHelp", "almostThere", "verifiedNeed", "new"] as const;

// B-73 K5 (and B-71): the help page explains each label in simple words, below a heading with the label text and icon.
test.each(["en", "ms"] as const)("in %s, the help page explains each label", async (locale) => {
  const { Help: help, Labels: labels } = messages[locale];
  renderIn(locale, (await Help({ params: Promise.resolve({ locale }) })) as ReactElement);
  expect(screen.getByText(/No real money moves|Tiada wang sebenar/)).toBeDefined();
  expect(screen.getByRole("heading", { level: 2, name: help.labelsTitle })).toBeDefined();
  expect(screen.getByText(help.labelsIntro)).toBeDefined();
  for (const key of keys) {
    const heading = screen.getByRole("heading", { level: 3, name: labels[key] });
    expect(heading.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(heading.nextElementSibling?.textContent).toBe(help.labelTexts[key]);
    for (const sentence of help.labelTexts[key].split(". ")) expect(sentence.split(" ").length).toBeLessThanOrEqual(20);
  }
});
