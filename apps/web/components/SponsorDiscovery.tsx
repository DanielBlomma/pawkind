import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useState } from "react";

import type { Cause } from "../lib/campaigns";
import { sponsorOpportunities } from "../lib/sponsorship";
import { useHydrated } from "../lib/useHydrated";
import { SimulationNotice } from "./SimulationNotice";
import { SponsorAmountField } from "./SponsorAmountField";
import { SponsorCauseFilter } from "./SponsorCauseFilter";
import { SponsorChoiceList } from "./SponsorChoiceList";
import { useSponsorChoice } from "./useSponsorChoice";

/** The discovery page. The controls wait for the scripts, else the hydration or a native submit loses the choice. */
export function SponsorDiscovery({ initialIds = [], initialAmount = "" }: { initialIds?: string[]; initialAmount?: string }) {
  const t = useTranslations();
  const disabled = !useHydrated();
  const [cause, setCause] = useState<Cause | "">("");
  const choice = useSponsorChoice(initialIds, initialAmount);
  const shown = sponsorOpportunities.filter(({ campaign }) => cause === "" || campaign.cause === cause);

  return (
    <>
      <h1>{t("Sponsors.title")}</h1>
      <p>{t("Sponsors.intro")}</p>
      <SimulationNotice flow="Sponsors" />
      <SponsorCauseFilter cause={cause} onChange={setCause} disabled={disabled} />
      <p>{t("Sponsors.rule")}</p>
      <p role="status" className="browse-count">
        {t("Browse.results", { count: shown.length })}
      </p>
      <form onSubmit={choice.onSubmit} noValidate>
        <SponsorChoiceList shown={shown} selected={choice.selected} error={choice.chooseError} onToggle={choice.toggle} disabled={disabled} />
        <SponsorAmountField
          value={choice.amountText}
          error={choice.amountError}
          onChange={choice.changeAmount}
          disabled={disabled}
        />
        <Button type="submit" disabled={disabled}>
          {t("Donate.continue")}
        </Button>
      </form>
    </>
  );
}
