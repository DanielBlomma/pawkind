import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { label } from "./views";

vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));
const { default: Help } = await import("../../app/[locale]/help/page");

afterEach(cleanup);

// The help text says: a computer model predicts the long wait, the label only gives visibility, and the model can be wrong.
test.each([
  ["en", /computer model predicts which cats and dogs/, /only gives these animals extra visibility/, /never hides a campaign or moves it down/, /model can be wrong/],
  ["ms", /Model komputer meramalkan kucing dan anjing/, /hanya memberi haiwan ini lebih perhatian/, /tidak pernah menyembunyikan kempen atau menurunkannya/, /boleh tersilap/],
] as const)("in %s, the help page explains the label", async (locale, ...parts) => {
  renderIn(locale, (await Help({ params: Promise.resolve({ locale }) })) as ReactElement);
  expect(screen.getByText(/No real money moves|Tiada wang sebenar/)).toBeDefined();
  expect(screen.getByRole("heading", { level: 2, name: new RegExp(label[locale]) })).toBeDefined();
  const text = screen.getByText(parts[0]);
  for (const part of parts) expect(text.textContent).toMatch(part);
  expect(text.textContent).toContain(label[locale]);
});
