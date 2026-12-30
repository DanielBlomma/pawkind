"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import type { PublicView } from "../../lib/publicCampaign";
import type { ShelterSummary } from "../../lib/shelterList";
import { firstSelected, mapDots, mapRows } from "../../lib/shelterMap";
import { MapDots } from "./MapDots";
import { MapDrawing, MapHead } from "./MapDrawing";
import { NowShowing } from "./NowShowing";
import { ShelterRows } from "./ShelterRows";

type Props = { shelters: ShelterSummary[]; list: PublicView[] | null };

/**
 * The map, the numbered list and the "Now showing" card. A dot and a row are native buttons that select the same
 * shelter. A selection does not move the focus.
 */
export function MapExplorer({ shelters, list }: Props) {
  const rows = mapRows(shelters);
  const [selected, setSelected] = useState(() => firstSelected(rows));
  const shelter = rows.find(({ id }) => id === selected);
  const parts = { rows, selected, onSelect: setSelected };
  const t = useTranslations("DiscoverMap");
  return (
    <div className="map-body">
      <div className="map-box">
        <MapHead />
        <div className="map-frame" role="group" aria-label={t("label", { count: mapDots(rows).length })}>
          <MapDrawing />
          <MapDots {...parts} />
        </div>
      </div>
      <div className="map-side">
        <ShelterRows {...parts} />
        {shelter && <NowShowing shelter={shelter} list={list} />}
      </div>
    </div>
  );
}
