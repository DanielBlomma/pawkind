import type { ReactElement } from "react";
import { expect, test, vi } from "vitest";

// The server functions of next-intl need the Next.js request scope, which a unit test does not have.
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

const { default: LocaleLayout } = await import("../app/[locale]/layout");

test.each(["en", "ms"])("the html lang attribute is %s", async (locale) => {
  const html = (await LocaleLayout({ children: null, params: Promise.resolve({ locale }) })) as ReactElement<{
    lang: string;
  }>;
  expect(html.type).toBe("html");
  expect(html.props.lang).toBe(locale);
});

test("an unknown locale gives a not found page", async () => {
  await expect(LocaleLayout({ children: null, params: Promise.resolve({ locale: "sv" }) })).rejects.toThrow();
});
