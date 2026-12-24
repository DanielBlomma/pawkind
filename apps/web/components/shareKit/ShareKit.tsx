"use client";

import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef } from "react";

import { useDashboard } from "../DashboardContext";
import { KitBody } from "./KitBody";
import { useShareKit } from "./useShareKit";

/**
 * The Share kit of a published campaign (B-139): closed by default, so the dashboard stays short and the job starts only
 * when the shelter opens it. heading: the id of the card heading, which says which campaign the kit is for.
 */
export function ShareKit({ id, heading }: { id: string; heading: string }) {
  const t = useTranslations("ShareKit");
  const { shelterId } = useDashboard();
  const { kit, shown, open, close, tryAgain } = useShareKit(shelterId, id);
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
      {shown && <KitBody kit={kit} tryAgain={again} />}
    </details>
  );
}
