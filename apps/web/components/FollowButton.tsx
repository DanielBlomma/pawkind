"use client";

import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";

import { followsEvent, isFollowing, readStoredFollows, toggleFollow } from "../lib/follows";
import { FollowToggle } from "./FollowToggle";

function subscribe(onChange: () => void) {
  window.addEventListener(followsEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(followsEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Follow without login: the browser keeps the animal ids in localStorage (#2214). */
export function FollowButton({ animalId, animal }: { animalId: string; animal: string }) {
  const t = useTranslations("Donate");
  const stored = useSyncExternalStore(subscribe, readStoredFollows, () => null);
  const [failed, setFailed] = useState(false);

  function onClick() {
    try {
      toggleFollow(animalId);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  const following = isFollowing(stored, animalId);
  return (
    <FollowToggle
      following={following}
      followingText={t("followingText", { animal })}
      error={failed ? t("followError") : null}
      onClick={onClick}
    />
  );
}
