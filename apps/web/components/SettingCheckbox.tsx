"use client";

import { Checkbox } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { setSetting, type SettingName } from "../lib/settings";
import { useSetting } from "../lib/useSetting";

/** One accessibility setting: a native checkbox with a visible label and a hint. A change applies at once. */
export function SettingCheckbox({ name }: { name: SettingName }) {
  const t = useTranslations("Settings");
  const on = useSetting(name);
  const hintId = `setting-${name}-hint`;
  return (
    <div className="settings-item">
      <Checkbox
        label={t(`${name}Label`)}
        checked={on}
        aria-describedby={hintId}
        onChange={(event) => setSetting(name, event.target.checked)}
      />
      <p id={hintId} className="pk-hint settings-hint">
        {t(`${name}Hint`)}
      </p>
    </div>
  );
}
