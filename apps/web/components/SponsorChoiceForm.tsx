import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { Cause } from "../lib/campaigns";
import { parseAmount } from "../lib/donation";
import type { PublicView } from "../lib/publicCampaign";
import { recommend } from "../lib/sponsorRanking";
import { sponsorshipLimits } from "../lib/sponsorship";
import { SponsorAmountField } from "./SponsorAmountField";
import { SponsorChoiceList } from "./SponsorChoiceList";
import { SponsorRecommendations } from "./SponsorRecommendations";
import { useSponsorChoice } from "./useSponsorChoice";

interface Props {
  /** The campaigns that the filter shows. */
  shown: PublicView[];
  /** The filter. The recommendations use it and the amount. */
  cause: Cause | "";
  /** The ids from the URL that are open campaigns of the API. */
  initialIds: string[];
  initialAmount: string;
  disabled: boolean;
}

/** The form of the discovery page: the recommendations, the checkboxes of the shown campaigns, the amount and Continue. */
export function SponsorChoiceForm({ shown, cause, initialIds, initialAmount, disabled }: Props) {
  const t = useTranslations("Donate");
  const choice = useSponsorChoice(initialIds, initialAmount);
  const amount = parseAmount(choice.amountText, sponsorshipLimits);
  const items = recommend(shown, { cause, amount: "error" in amount ? null : amount.amount });
  return (
    <form onSubmit={choice.onSubmit} noValidate>
      <SponsorRecommendations items={items} selected={choice.selected} onToggle={choice.toggle} disabled={disabled} />
      <SponsorChoiceList shown={shown} selected={choice.selected} error={choice.chooseError} onToggle={choice.toggle} disabled={disabled} />
      <div className="pk-card">
        <SponsorAmountField value={choice.amountText} error={choice.amountError} onChange={choice.changeAmount} disabled={disabled} />
        <Button type="submit" disabled={disabled}>
          {t("continue")}
        </Button>
      </div>
    </form>
  );
}
