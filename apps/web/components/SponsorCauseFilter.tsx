import { Select } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { causeValues, type Cause } from "../lib/campaigns";

interface Props {
  cause: Cause | "";
  onChange: (cause: Cause | "") => void;
  disabled: boolean;
}

/** The filter by type of help. It changes only the list on the page, so the form never submits. */
export function SponsorCauseFilter({ cause, onChange, disabled }: Props) {
  const t = useTranslations();
  return (
    <form role="search" className="sponsor-filter" onSubmit={(event) => event.preventDefault()}>
      <Select
        label={t("Browse.causeLabel")}
        value={cause}
        onChange={(event) => onChange(event.target.value as Cause | "")}
        disabled={disabled}
      >
        <option value="">{t("Browse.allCauses")}</option>
        {causeValues.map((value) => (
          <option key={value} value={value}>
            {t(`Causes.${value}`)}
          </option>
        ))}
      </Select>
    </form>
  );
}
