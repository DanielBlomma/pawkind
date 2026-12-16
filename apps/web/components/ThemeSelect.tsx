"use client";

import { Select, type ThemeName } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

import { isThemeName, themeStorageKey } from "../lib/theme";

const themeEvent = "pawkind-theme-change";

function subscribe(onChange: () => void) {
  window.addEventListener(themeEvent, onChange);
  return () => window.removeEventListener(themeEvent, onChange);
}

function currentTheme(): ThemeName {
  const theme = document.documentElement.dataset.theme;
  return isThemeName(theme) ? theme : "default";
}

function selectTheme(theme: ThemeName) {
  if (theme === "default") {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = theme;
  }
  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // The browser can block localStorage. Then the choice applies to this page only.
  }
  window.dispatchEvent(new Event(themeEvent));
}

export function ThemeSelect() {
  const t = useTranslations("Header");
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "default" as const);
  return (
    <Select
      label={t("theme")}
      value={theme}
      onChange={(event) => {
        if (isThemeName(event.target.value)) selectTheme(event.target.value);
      }}
    >
      <option value="default">{t("themeDefault")}</option>
      <option value="high-contrast">{t("themeHighContrast")}</option>
    </Select>
  );
}
