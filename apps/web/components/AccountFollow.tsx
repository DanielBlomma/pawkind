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
}

/**
 * Follow of a logged-in donor (B-119): the account keeps the follow of the campaign. One request at a time. A failure
 * keeps the old state and shows an alert.
 */
export function AccountFollow({ campaignId, animal, followed }: Props) {
  const t = useTranslations("Donor");
  const busy = useRef(false);
  const [following, setFollowing] = useState(followed);
  const [failed, setFailed] = useState(false);

  async function onClick() {
    if (busy.current) return;
    busy.current = true;
    setFailed(false);
    const saved = await setFollow(campaignId, !following).catch(() => false);
    if (saved) setFollowing(!following);
    setFailed(!saved);
    busy.current = false;
  }

  return <FollowToggle animal={animal} following={following} error={failed ? t("followError") : null} onClick={onClick} />;
}
