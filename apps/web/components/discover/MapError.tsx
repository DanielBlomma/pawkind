"use client";

import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

/**
 * The error state of the map, the same as the rest of Discover: a status text and Try again. Try again loads the
 * whole page again, so the map and the campaign list both read the API again.
 */
export function MapError() {
  const t = useTranslations();
  return (
    <div className="map-error">
      <p role="status">{t("DiscoverMap.error")}</p>
      <Button variant="secondary" onClick={() => window.location.reload()}>
        {t("Browse.tryAgain")}
      </Button>
    </div>
  );
}
