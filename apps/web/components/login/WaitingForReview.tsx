import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

/** The status of a new shelter in text, and why it cannot publish yet (B-62). The icon and the words show the status. */
export function WaitingForReview() {
  const t = useTranslations("Shelter");
  return (
    <StatusMessage tone="warning" title={t("waiting")}>
      <p>{t("waitingText")}</p>
    </StatusMessage>
  );
}
