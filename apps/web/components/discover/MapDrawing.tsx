import { useTranslations } from "next-intl";

import { border, gridColumns, gridRows, peninsula, thailand } from "./mapShapes";

/**
 * The self-hosted map of the artifact: an inline SVG with no external request. It is decoration under the dots: the
 * map frame has the name of the map, and the list next to the map is the full text alternative.
 */
export function MapDrawing() {
  const t = useTranslations("DiscoverMap");
  return (
    <div className="map-drawing" aria-hidden="true">
      <svg viewBox="0 0 560 660" data-pk-backdrop="">
        <g className="map-grid">
          {gridRows.map((y) => (
            <line key={`y${y}`} x1="0" y1={y} x2="560" y2={y} />
          ))}
          {gridColumns.map((x) => (
            <line key={`x${x}`} x1={x} y1="0" x2={x} y2="660" />
          ))}
        </g>
        <path className="map-neighbour" d={thailand} />
        <path className="map-land" d={peninsula} />
        <path className="map-border" d={border} />
        <ellipse className="map-land" cx="72" cy="166" rx="7" ry="10" />
        <ellipse className="map-neighbour map-island" cx="474" cy="626" rx="14" ry="6" />
        <g className="map-names">
          <text x="150" y="40">
            {t("thailand")}
          </text>
          <text x="440" y="650">
            {t("singapore")}
          </text>
          <text x="40" y="470" transform="rotate(-62 40 470)">
            {t("strait")}
          </text>
          <text x="450" y="300" transform="rotate(80 450 300)">
            {t("sea")}
          </text>
        </g>
      </svg>
    </div>
  );
}

/** The line above the map: the area and the range of the coordinates. */
export function MapHead() {
  const t = useTranslations("DiscoverMap");
  return (
    <p className="map-head">
      <span>{t("area")}</span>
      <span>{t("range")}</span>
    </p>
  );
}
