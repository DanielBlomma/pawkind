import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

/** The error state of Discover when the API does not answer: the status text and a Try again button. */
export function CampaignListError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("Browse");
  return (
    <>
      <p role="status" className="browse-count">
        {t("loadError")}
      </p>
      <Button variant="secondary" onClick={onRetry}>
        {t("tryAgain")}
      </Button>
    </>
  );
}
