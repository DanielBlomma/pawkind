"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { setFollow } from "../lib/donorActions";
import { FollowToggle } from "./FollowToggle";

interface Props {
  campaignId: string;
  animal: string;
  /** The follow in the account when the page loaded. */
  followed: boolean;
  /** The one follow error of the receipt (ReceiptNext): also a failed save of the sign-up. */
  failed: boolean;
  onSaved: (saved: boolean) => void;
}

/**
 * Follow of a logged-in donor (B-119): the account keeps the follow of the campaign. One request at a time. A failure
 * keeps the old state and shows an alert.
 */
export function AccountFollow({ campaignId, animal, followed, failed, onSaved }: Props) {
  const t = useTranslations("Donor");
  const busy = useRef(false);
  const [following, setFollowing] = useState(followed);

  async function onClick() {
    if (busy.current) return;
    busy.current = true;
    const saved = await setFollow(campaignId, !following).catch(() => false);
    if (saved) setFollowing(!following);
    onSaved(saved);
    busy.current = false;
  }

  return (
    <FollowToggle
      following={following}
      followingText={t("followingText", { animal })}
      error={failed ? t("followError") : null}
      onClick={onClick}
    />
  );
}
