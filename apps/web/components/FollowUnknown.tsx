"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { useRouter } from "../i18n/navigation";

/** The API did not give the follow of the donor (B-119): an alert and Try again in place of a wrong toggle. */
export function FollowUnknown() {
  const t = useTranslations("Donor");
  const router = useRouter();
  return (
    <StatusMessage tone="danger" title={t("followLoadError")} className="donate-follow">
      <Button variant="secondary" onClick={() => router.refresh()}>
        {t("retry")}
      </Button>
    </StatusMessage>
  );
}
