import { StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { Account } from "../../lib/session";
import { WaitingForReview } from "./WaitingForReview";

export type Review = Pick<Account, "shelter_status" | "shelter_reason">;

/** The review status of the own shelter in words (B-26): waiting, approved, or rejected with the reason. */
export function ReviewStatus({ review }: { review: Review }) {
  const t = useTranslations("Shelter");
  if (review.shelter_status === "approved") {
    return (
      <StatusMessage tone="success" title={t("approved")}>
        <p>{t("approvedText")}</p>
      </StatusMessage>
    );
  }
  if (review.shelter_status === "rejected") {
    return (
      <StatusMessage tone="danger" title={t("rejected")}>
        <p>{t("rejectedText")}</p>
        {review.shelter_reason && (
          <p className="moderation-text">{t("rejectedReason", { reason: review.shelter_reason })}</p>
        )}
      </StatusMessage>
    );
  }
  return <WaitingForReview />;
}
