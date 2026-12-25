import type { Page } from "@playwright/test";

import { settings, settingsEvent } from "../../../apps/web/lib/settings";
import { themeNames } from "../../../packages/design-system/src/themes";

/** The themes of the app (themeNames of the design system). */
export const themes: readonly string[] = themeNames;

/**
 * Sets a theme on the current page, the same as the theme setting (setSetting in lib/settings): the data attribute
 * on html (none for the default theme), localStorage and the change event. The header has no Theme select since
 * B-92; the Settings page tests use the High contrast checkbox itself.
 */
export async function setTheme(page: Page, theme: string) {
  // The old header select waited for the page; a late render of a page that still loads can lose the attribute.
  await page.waitForLoadState("networkidle");
  await applyTheme(page, theme);
}

/** The same as setTheme, without the wait for the network. For a state that holds a request open (B-138). */
export async function applyTheme(page: Page, theme: string) {
  const { key, attribute, on } = settings.contrast;
  await page.evaluate(
    ([value, key, attribute, on, event]) => {
      const data = document.documentElement.dataset;
      if (value === on) data[attribute] = value;
      else delete data[attribute];
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        // A test can block localStorage. Then the theme applies to this page only, as in the app.
        if (!(error instanceof DOMException)) throw error;
      }
      window.dispatchEvent(new Event(event));
    },
    [theme, key, attribute, on, settingsEvent] as const,
  );
}
