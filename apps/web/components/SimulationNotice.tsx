import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

/** The notice on each page of the donation flow: the payment is simulated, and the flow asks for no account and no card. */
export function SimulationNotice() {
  const t = useTranslations("Donate");
  return (
    <StatusMessage tone="info" title={t("noticeTitle")} className="donate-notice">
      <p className="demo-label">{t("simulatedLabel")}</p>
      <p>{t("noticeText")}</p>
    </StatusMessage>
  );
}
