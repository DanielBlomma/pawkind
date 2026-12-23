"use client";

import { useTranslations } from "next-intl";

import { useRouter } from "../../i18n/navigation";
import { CampaignListError } from "../CampaignListError";

/** The API does not answer: the same error state as Discover, and Try again reads the page again. */
export function ShelterPageError() {
  const t = useTranslations("ShelterPage");
  const router = useRouter();
  return (
    <div className="shelter-error">
      <h1>{t("loadErrorTitle")}</h1>
      <CampaignListError onRetry={() => router.refresh()} />
    </div>
  );
}
