import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, test, vi } from "vitest";

import { SettingsPage } from "../components/SettingsPage";
import { ThemeSelect } from "../components/ThemeSelect";
import { settingNames, settings, settingsScript, type SettingName } from "../lib/settings";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

const html = document.documentElement;

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const name of settingNames) delete html.dataset[settings[name].attribute];
});

/** A matchMedia that matches only the given queries, as an OS with these preferences. */
function stubOs(...queries: string[]) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: queries.includes(query) }));
}

function runScript() {
  new Function(settingsScript)();
}

function attributes() {
  return Object.fromEntries(settingNames.map((name) => [name, html.dataset[settings[name].attribute]]));
}

function renderPage(locale: "en" | "ms" = "en") {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : ms}>
      <ThemeSelect />
      <SettingsPage />
    </NextIntlClientProvider>,
  );
}

const labels: Record<SettingName, string> = {
  contrast: "High contrast",
  largeText: "Larger text",
  simplified: "Simplified view",
  reducedMotion: "Reduced motion",
};

test("without a saved choice, all settings are off on a device with no preferences", () => {
  stubOs();
  runScript();
  expect(attributes()).toEqual({ contrast: undefined, largeText: undefined, simplified: undefined, reducedMotion: undefined });
});

test("without a saved choice, the OS contrast and motion preferences are the default", () => {
  stubOs("(prefers-contrast: more)", "(prefers-reduced-motion: reduce)");
  runScript();
  expect(attributes()).toEqual({
    contrast: "high-contrast",
    largeText: undefined,
    simplified: undefined,
    reducedMotion: "reduce",
  });
});

test("a saved choice wins over the OS preference, and an unknown value follows the OS", () => {
  stubOs("(prefers-contrast: more)", "(prefers-reduced-motion: reduce)");
  localStorage.setItem("pawkind-theme", "default");
  localStorage.setItem("pawkind-motion", "x");
  localStorage.setItem("pawkind-text-size", "large");
  localStorage.setItem("pawkind-view", "simple");
  runScript();
  expect(attributes()).toEqual({ contrast: undefined, largeText: "large", simplified: "simple", reducedMotion: "reduce" });
});

test("the OS preferences apply when the browser blocks localStorage", () => {
  stubOs("(prefers-contrast: more)", "(prefers-reduced-motion: reduce)");
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  runScript();
  expect(attributes()).toMatchObject({ contrast: "high-contrast", reducedMotion: "reduce" });
});

test("each checkbox changes html at once and keeps the choice in localStorage", () => {
  renderPage();
  for (const name of settingNames) {
    const setting = settings[name];
    const checkbox = screen.getByRole("checkbox", { name: labels[name] }) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);

    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
    expect(html.dataset[setting.attribute]).toBe(setting.on);
    expect(localStorage.getItem(setting.key)).toBe(setting.on);

    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(false);
    expect(html.dataset[setting.attribute]).toBeUndefined();
    expect(localStorage.getItem(setting.key)).toBe(setting.off);
  }
});

test("the saved choices come back after a reload", () => {
  renderPage();
  for (const name of settingNames) fireEvent.click(screen.getByRole("checkbox", { name: labels[name] }));
  cleanup();
  for (const name of settingNames) delete html.dataset[settings[name].attribute];

  // A reload: the head script runs first, then the page renders.
  stubOs();
  runScript();
  renderPage();
  for (const name of settingNames) {
    expect((screen.getByRole("checkbox", { name: labels[name] }) as HTMLInputElement).checked).toBe(true);
  }
});

test("the theme select and the high contrast checkbox show the same state", () => {
  renderPage();
  const select = screen.getByRole("combobox", { name: "Theme" }) as HTMLSelectElement;
  const checkbox = screen.getByRole("checkbox", { name: "High contrast" }) as HTMLInputElement;

  fireEvent.change(select, { target: { value: "high-contrast" } });
  expect(checkbox.checked).toBe(true);
  expect(html.dataset.theme).toBe("high-contrast");
  expect(localStorage.getItem("pawkind-theme")).toBe("high-contrast");

  fireEvent.click(checkbox);
  expect(select.value).toBe("default");
  expect(html.dataset.theme).toBeUndefined();
});

test("each checkbox has a visible label and a hint in ms", () => {
  renderPage("ms");
  expect(screen.getByRole("heading", { level: 1, name: "Tetapan kebolehcapaian" })).toBeDefined();
  expect(screen.getByRole("group", { name: "Paparan dan gerakan" })).toBeDefined();
  const checkbox = screen.getByRole("checkbox", { name: "Kurangkan gerakan" });
  expect(checkbox.getAttribute("aria-describedby")).toBe("setting-reducedMotion-hint");
  expect(document.getElementById("setting-reducedMotion-hint")?.textContent).toBe(
    "Tiada animasi dan tiada kandungan yang bergerak.",
  );
});
