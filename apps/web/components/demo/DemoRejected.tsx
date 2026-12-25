import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

/** The demo moderator rejected the campaign: the status and the reason, so the shelter can change it and send it again. */
export function DemoRejected({ reason }: { reason: string }) {
  const t = useTranslations("Shelter");
  return (
    <StatusMessage tone="warning" title={t("status.rejected")}>
      <p>{t("rejectedReason", { reason })}</p>
    </StatusMessage>
  );
}
