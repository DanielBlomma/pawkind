import { TextField } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import type { AmountError } from "../lib/donation";
import { formatMoney } from "../lib/money";
import { sponsorshipLimits } from "../lib/sponsorship";

interface Props {
  value: string;
  error: AmountError | null;
  onChange: (text: string) => void;
  disabled: boolean;
}

/** The one amount of a sponsorship, with the limits in the hint and in the errors. */
export function SponsorAmountField({ value, error, onChange, disabled }: Props) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const limits = { min: formatMoney(sponsorshipLimits.min, locale), max: formatMoney(sponsorshipLimits.max, locale) };
  const errorText: Record<AmountError, string> = {
    required: t("Donate.errorRequired"),
    format: t("Donate.errorFormat"),
    comma: t("Donate.errorComma"),
    min: t("Donate.errorMin", limits),
    max: t("Donate.errorMax", limits),
  };
  return (
    <TextField
      label={t("Sponsors.amountLabel")}
      hint={t("Sponsors.amountHint", limits)}
      error={error ? errorText[error] : undefined}
      name="amount"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className="donate-other"
    />
  );
}
