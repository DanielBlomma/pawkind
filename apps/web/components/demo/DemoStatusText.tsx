import { useTranslations } from "next-intl";

import type { DemoStatus } from "../../lib/demo/demoTypes";

/** The message key of each demo status (Shelter.status and Shelter.statusHint). */
const statusKey = { draft: "draft", waiting: "waiting", published: "published", rejected: "rejected" } as const;

/** The status of a demo item as text, never by colour alone (#2126), and the reason of the moderator when rejected. */
export function DemoStatusText({ status, reason }: { status: DemoStatus; reason?: string }) {
  const t = useTranslations("Shelter");
  return (
    <>
      <p className="shelter-status">{t(`status.${statusKey[status]}`)}</p>
      <p>{t(`statusHint.${statusKey[status]}`)}</p>
      {status === "rejected" && reason ? <p className="demo-reason">{t("rejectedReason", { reason })}</p> : null}
    </>
  );
}
