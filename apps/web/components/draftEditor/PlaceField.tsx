import { useMessages, useTranslations } from "next-intl";

import { locationValues } from "../../lib/demoTypes";

type Props = { value: string; onChange: (place: string) => void; disabled: boolean };

/** One native select of a Malaysian state or federal territory (#2749), in the order of the names. */
export function PlaceField({ value, onChange, disabled }: Props) {
  const t = useTranslations("DraftEditor");
  const names = useMessages().Locations as Record<string, string>;
  const places = [...locationValues].sort((a, b) => names[a].localeCompare(names[b]));
  return (
    <div className="pk-field">
      <label className="pk-label" htmlFor="nc-place">
        {t("placeLabel")}
      </label>
      <span id="nc-place-hint" className="pk-hint">
        {t("placeHint")}
      </span>
      <select
        id="nc-place"
        className="pk-select"
        value={value}
        aria-describedby="nc-place-hint"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{t("placeEmpty")}</option>
        {places.map((id) => (
          <option key={id} value={id}>
            {names[id]}
          </option>
        ))}
      </select>
    </div>
  );
}
