import { cleanup, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { vi } from "vitest";

import { SettingsPage } from "../../components/SettingsPage";
import { settingNames, settings, settingsScript, type SettingName } from "../../lib/settings";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";

export const html = document.documentElement;

/** Removes the choices, the stubs and the html attributes after each test. */
export function resetSettings() {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const name of settingNames) delete html.dataset[settings[name].attribute];
}

/** A matchMedia that matches only the given queries, as an OS with these preferences. */
export function stubOs(...queries: string[]) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: queries.includes(query) }));
}

export function runScript() {
  new Function(settingsScript)();
}

export function attributes() {
  return Object.fromEntries(settingNames.map((name) => [name, html.dataset[settings[name].attribute]]));
}

export function renderPage(locale: "en" | "ms" = "en") {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : ms}>
      <SettingsPage />
    </NextIntlClientProvider>,
  );
}

export const labels: Record<SettingName, string> = {
  contrast: "High contrast",
  largeText: "Larger text",
  simplified: "Simplified view",
  reducedMotion: "Reduced motion",
};
