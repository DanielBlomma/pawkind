import type { Page } from "@playwright/test";

import { darkSectionTheme, themes } from "../../../../packages/design-system/src/themes";

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;

/** The expected theme and colours of html, the body, the header and the footer in each theme (design system). */
export function expectedColours(theme: "default" | "high-contrast") {
  const page = themes[theme];
  const shell = theme === "default" ? darkSectionTheme : page;
  return {
    theme,
    body: rgb(page.surface),
    header: `${rgb(shell.surfaceRaised)} ${rgb(shell.foreground)}`,
    footer: `${rgb(shell.surfaceRaised)} ${rgb(shell.foregroundMuted)}`,
  };
}

/** The theme and colours that the page shows now. */
export const colours = (page: Page) =>
  page.evaluate(() => {
    const look = (selector: string) => {
      const style = getComputedStyle(document.querySelector(selector)!);
      return `${style.backgroundColor} ${style.color}`;
    };
    return {
      theme: document.documentElement.dataset.theme ?? "default",
      body: getComputedStyle(document.body).backgroundColor,
      header: look("header"),
      footer: look("footer"),
    };
  });
