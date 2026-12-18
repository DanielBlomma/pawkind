import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useId } from "react";

import type { PublicView } from "../lib/publicCampaign";
import { SponsorOpportunityCard } from "./SponsorOpportunityCard";

interface Props {
  shown: PublicView[];
  selected: string[];
  error: boolean;
  onToggle: (id: string, checked: boolean) => void;
  disabled: boolean;
}

/** The checkboxes of the shown opportunities, the error when no campaign is selected, and the count of the selection. */
export function SponsorChoiceList({ shown, selected, error, onToggle, disabled }: Props) {
  const t = useTranslations("Sponsors");
  const errorId = useId();
  return (
    <fieldset className="pk-fieldset" aria-describedby={error ? errorId : undefined}>
      <legend className="pk-legend">{t("campaignsLegend")}</legend>
      <p className="pk-hint">{t("campaignsHint")}</p>
      {error ? <StatusMessage id={errorId} tone="danger" title={t("errorChoose")} className="donate-error" /> : null}
      <ul className="browse-list sponsor-list">
        {shown.map((view) => (
          <SponsorOpportunityCard
            key={view.campaign.id}
            view={view}
            checked={selected.includes(view.campaign.id)}
            onToggle={onToggle}
            disabled={disabled}
          />
        ))}
      </ul>
      <p className="browse-count">{t("selected", { count: selected.length })}</p>
    </fieldset>
  );
}
