import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

interface Props {
  animal: string;
  following: boolean;
  /** The text of a failed save, or null. */
  error: string | null;
  onClick: () => void;
}

/** The Follow toggle of the receipt. The state shows as text and a tick, not by colour alone. */
export function FollowToggle({ animal, following, error, onClick }: Props) {
  const t = useTranslations("Donate");
  return (
    <div className="donate-follow">
      {error ? <StatusMessage tone="danger" title={error} className="donate-error" /> : null}
      <Button variant="secondary" aria-pressed={following} onClick={onClick}>
        {following ? (
          <>
            <span aria-hidden="true">✓ </span>
            {t("following")}
          </>
        ) : (
          t("follow")
        )}
      </Button>
      {/* Always on the page, so a screen reader says the new text after a push. */}
      <p role="status">{following ? t("followingText", { animal }) : ""}</p>
    </div>
  );
}
