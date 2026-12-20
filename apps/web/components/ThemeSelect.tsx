"use client";

import { Select } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { setSetting, settings } from "../lib/settings";
import { useSetting } from "../lib/useSetting";

/** The theme select of the settings page. It shows and changes the high contrast setting of the settings page. */
export function ThemeSelect() {
  const t = useTranslations("Header");
  const highContrast = useSetting("contrast");
  return (
    <Select
      label={t("theme")}
      value={highContrast ? settings.contrast.on : settings.contrast.off}
      onChange={(event) => setSetting("contrast", event.target.value === settings.contrast.on)}
    >
      <option value={settings.contrast.off}>{t("themeDefault")}</option>
      <option value={settings.contrast.on}>{t("themeHighContrast")}</option>
    </Select>
  );
}
