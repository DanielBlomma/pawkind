"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";

import { followsEvent, isFollowing, readStoredFollows, toggleFollow } from "../lib/follows";

function subscribe(onChange: () => void) {
  window.addEventListener(followsEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(followsEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The Follow toggle of the receipt. The state shows as text and a tick, not by colour alone. */
export function FollowButton({ animalId, animal }: { animalId: string; animal: string }) {
  const t = useTranslations("Donate");
  const stored = useSyncExternalStore(subscribe, readStoredFollows, () => null);
  const following = isFollowing(stored, animalId);
  const [failed, setFailed] = useState(false);

  function onClick() {
    try {
      toggleFollow(animalId);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="donate-follow">
      {failed ? <StatusMessage tone="danger" title={t("followError")} className="donate-error" /> : null}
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
