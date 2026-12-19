import { useRef, useState, type FormEvent } from "react";

import type { ReportReason } from "../../lib/moderation";
import { reportCampaign, type ReportResult } from "../../lib/reportCampaign";

export type ReportError = Exclude<ReportResult, "ok">;

/**
 * The send of one report (B-26): one request at a time, the check of the reason, the error and the confirmation.
 * No reason sends nothing. Each send without a reason gives a new alert (missingCount), so a screen reader says it.
 */
export function useReport(campaignId: string) {
  const sending = useRef(false);
  const [sendingNow, setSendingNow] = useState(false);
  const [missingCount, setMissingCount] = useState(0);
  const [error, setError] = useState<ReportError | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const reason = data.get("reason");
    setError(null);
    if (typeof reason !== "string") {
      setMissingCount((count) => count + 1);
      return form.querySelector<HTMLInputElement>("input[name=reason]")?.focus();
    }
    setMissingCount(0);
    sending.current = true;
    setSendingNow(true);
    const note = String(data.get("note") ?? "");
    // A failed call of the action (no network) is the same as no answer of the API.
    const result = await reportCampaign(campaignId, reason as ReportReason, note).catch(() => "unavailable" as const);
    sending.current = false;
    setSendingNow(false);
    if (result === "ok") return setDone(true);
    setError(result);
  }

  return { onSubmit, sendingNow, missingCount, error, done };
}
