"use client";

import { useEffect } from "react";

import { visitSession } from "../lib/visitSession";

/**
 * A push on an element with data-visit ("click" or "share") sends one anonymous event (docs/event-log.md). The campaign
 * is the data-campaign of the element or of a parent. sendBeacon does not stop a link. It renders nothing.
 */
export function VisitEvents() {
  useEffect(() => {
    document.addEventListener("click", sendVisit, true);
    return () => document.removeEventListener("click", sendVisit, true);
  }, []);
  return null;
}

export function sendVisit(event: Event) {
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-visit]") : null;
  const campaignId = target?.closest<HTMLElement>("[data-campaign]")?.dataset.campaign;
  if (!target || !campaignId) return;
  const body = JSON.stringify({ kind: target.dataset.visit, campaignId, session: visitSession() });
  try {
    navigator.sendBeacon("/api/events", body);
  } catch {
    // No beacon in this browser: no event.
  }
}
