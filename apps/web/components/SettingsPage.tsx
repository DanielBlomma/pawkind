import { useTranslations } from "next-intl";

import { settingNames } from "../lib/settings";
import { SettingCheckbox } from "./SettingCheckbox";
import { ThemeSelect } from "./ThemeSelect";

/** The accessibility settings page. All text comes from the message files. */
export function SettingsPage() {
  const t = useTranslations("Settings");
  return (
    <>
      <h1>{t("title")}</h1>
      <p>{t("intro")}</p>
      <div className="pk-card">
        <ThemeSelect />
        <fieldset className="pk-fieldset">
          <legend className="pk-legend">{t("legend")}</legend>
          {settingNames.map((name) => (
            <SettingCheckbox key={name} name={name} />
          ))}
        </fieldset>
      </div>
      <p>{t("note")}</p>
    </>
  );
}
