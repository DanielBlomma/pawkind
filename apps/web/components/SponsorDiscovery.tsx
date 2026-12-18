import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useState } from "react";

import type { Cause } from "../lib/campaigns";
import type { PublicView } from "../lib/publicCampaign";
import { idsInList, openCampaigns } from "../lib/sponsorOpportunities";
import { useHydrated } from "../lib/useHydrated";
import { SimulationNotice } from "./SimulationNotice";
import { SponsorCauseFilter } from "./SponsorCauseFilter";
import { SponsorChoiceForm } from "./SponsorChoiceForm";
import { useCampaignList } from "./useCampaignList";

interface Props {
  initial: PublicView[] | null;
  initialIds?: string[];
  initialAmount?: string;
}

/**
 * The discovery page. The controls wait for the scripts, else the hydration or a native submit loses the choice.
 * When the API does not answer, the page shows the status and Try again of Discover.
 */
export function SponsorDiscovery({ initial, initialIds = [], initialAmount = "" }: Props) {
  const t = useTranslations();
  const disabled = !useHydrated();
  const [cause, setCause] = useState<Cause | "">("");
  const { list, retry } = useCampaignList(initial);
  const open = list && openCampaigns(list);
  const shown = (open ?? []).filter(({ campaign }) => cause === "" || campaign.cause === cause);

  return (
    <>
      <h1>{t("Sponsors.title")}</h1>
      <p>{t("Sponsors.intro")}</p>
      <SimulationNotice flow="Sponsors" />
      <SponsorCauseFilter cause={cause} onChange={setCause} disabled={disabled} />
      <p>{t("Sponsors.rule")}</p>
      <p role="status" className="browse-count">
        {open ? t("Browse.results", { count: shown.length }) : t("Browse.loadError")}
      </p>
      {open ? (
        <SponsorChoiceForm shown={shown} cause={cause} initialIds={idsInList(initialIds, open)} initialAmount={initialAmount} disabled={disabled} />
      ) : (
        <Button variant="secondary" onClick={retry}>
          {t("Browse.tryAgain")}
        </Button>
      )}
    </>
  );
}
