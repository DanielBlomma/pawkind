"use client";

import { useMessages, useTranslations } from "next-intl";

import { withField, type Update } from "../../lib/shelterPage/editorPage";
import type { PageStore } from "../../lib/shelterPage/store";
import { useFieldSaver } from "../../lib/shelterPage/useFieldSaver";
import { EditStatus } from "./EditStatus";

type Props = { place: string | null; store: PageStore; update: Update };

/** One select of a Malaysian state or territory (#2749): the places of the Locations messages. It saves at once. */
export function PlaceSelect({ place, store, update }: Props) {
  const t = useTranslations("ShelterEdit");
  const name = useTranslations("Locations");
  const places = Object.keys(useMessages().Locations);
  const { status, save } = useFieldSaver(
    place ?? "",
    (a, b) => a === b,
    (id) => store.place(id),
    (value) => update(withField("place", value)),
  );
  return (
    <div className="edit-place">
      <label htmlFor="edit-place" className="shelter-eyebrow">
        {t("place")}
      </label>
      <select
        id="edit-place"
        className="pk-select edit-select"
        value={place ?? ""}
        aria-describedby="edit-place-status"
        onChange={(event) => save(event.target.value)}
      >
        {!place && <option value="">{t("noPlace")}</option>}
        {places.map((id) => (
          <option key={id} value={id}>
            {name(id)}
          </option>
        ))}
      </select>
      <EditStatus id="edit-place-status" status={status} />
    </div>
  );
}
