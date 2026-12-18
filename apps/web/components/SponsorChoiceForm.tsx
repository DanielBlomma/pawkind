import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { PublicView } from "../lib/publicCampaign";
import { SponsorAmountField } from "./SponsorAmountField";
import { SponsorChoiceList } from "./SponsorChoiceList";
import { useSponsorChoice } from "./useSponsorChoice";

interface Props {
  /** The campaigns that the filter shows. */
  shown: PublicView[];
  /** The ids from the URL that are open campaigns of the API. */
  initialIds: string[];
  initialAmount: string;
  disabled: boolean;
}

/** The form of the discovery page: the checkboxes of the shown campaigns, the amount and Continue. */
export function SponsorChoiceForm({ shown, initialIds, initialAmount, disabled }: Props) {
  const t = useTranslations("Donate");
  const choice = useSponsorChoice(initialIds, initialAmount);
  return (
    <form onSubmit={choice.onSubmit} noValidate>
      <SponsorChoiceList shown={shown} selected={choice.selected} error={choice.chooseError} onToggle={choice.toggle} disabled={disabled} />
      <SponsorAmountField value={choice.amountText} error={choice.amountError} onChange={choice.changeAmount} disabled={disabled} />
      <Button type="submit" disabled={disabled}>
        {t("continue")}
      </Button>
    </form>
  );
}
