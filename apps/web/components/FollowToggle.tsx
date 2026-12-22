import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

interface Props {
  following: boolean;
  /** The status text when the donor follows: the browser keeps it, or the account keeps it. */
  followingText: string;
  /** The text of a failed save, or null. */
  error: string | null;
  onClick: () => void;
}

/** The Follow toggle of the receipt. The state shows as text and a tick, not by colour alone. */
export function FollowToggle({ following, followingText, error, onClick }: Props) {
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
      <p role="status">{following ? followingText : ""}</p>
    </div>
  );
}
