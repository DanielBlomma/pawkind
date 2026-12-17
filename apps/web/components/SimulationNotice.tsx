import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

/**
 * The notice on each page of a simulated flow: no real money moves, and the flow asks for no account and no card.
 * The donation flow and the sponsorship flow each have their own text.
 */
export function SimulationNotice({ flow = "Donate" }: { flow?: "Donate" | "Sponsors" }) {
  const t = useTranslations(flow);
  return (
    <StatusMessage tone="info" title={t("noticeTitle")} className="donate-notice">
      <p className="demo-label">{t("simulatedLabel")}</p>
      <p>{t("noticeText")}</p>
    </StatusMessage>
  );
}
