"use client";

import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef } from "react";

import { useDashboard } from "../DashboardContext";
import { KitBody } from "./KitBody";
import { ShareImages } from "./ShareImages";
import type { ShareImageProps } from "./ShareImageItem";
import { useShareKit } from "./useShareKit";

/**
 * The Share kit of a published campaign (B-139): closed by default, so the dashboard stays short and the job starts only
 * when the shelter opens it. The images (B-143) come first and stay after a close, so a download runs only one time.
 */
export function ShareKit(props: ShareImageProps) {
  const { id, heading } = props;
  const t = useTranslations("ShareKit");
  const { shelterId } = useDashboard();
  const { kit, shown, opened, open, close, tryAgain } = useShareKit(shelterId, id);
  const details = useRef<HTMLDetailsElement>(null);
  // The shelter can open the kit before hydration: then no toggle event comes.
  const openedEarly = useEffectEvent(() => {
    if (details.current?.open) open();
  });
  useEffect(() => openedEarly(), []);
  function again() {
    // The button goes away, so the focus goes back to the summary of the kit.
    details.current?.querySelector("summary")?.focus();
    tryAgain();
  }
  return (
    <details ref={details} className="share-kit" onToggle={(event) => (event.currentTarget.open ? open() : close())}>
      <summary aria-describedby={heading}>{t("title")}</summary>
      {opened && <ShareImages {...props} />}
      {shown && <KitBody kit={kit} tryAgain={again} />}
    </details>
  );
}
