import { useRef, useState, type FormEvent } from "react";

import type { ReportReason } from "../../lib/moderation";
import { reportCampaign } from "../../lib/reportCampaign";

/**
 * The send of one report (B-26): one request at a time, the check of the reason, the failure and the confirmation.
 * No reason sends nothing. Each send without a reason gives a new alert (missingCount), so a screen reader says it.
 */
export function useReport(campaignId: string) {
  const sending = useRef(false);
  const [sendingNow, setSendingNow] = useState(false);
  const [missingCount, setMissingCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const reason = data.get("reason");
    setFailed(false);
    if (typeof reason !== "string") {
      setMissingCount((count) => count + 1);
      return form.querySelector<HTMLInputElement>("input[name=reason]")?.focus();
    }
    setMissingCount(0);
    sending.current = true;
    setSendingNow(true);
    const note = String(data.get("note") ?? "");
    // A failed call of the action (no network) is the same as no answer of the API.
    const sent = await reportCampaign(campaignId, reason as ReportReason, note).catch(() => false);
    sending.current = false;
    setSendingNow(false);
    setDone(sent);
    setFailed(!sent);
  }

  return { onSubmit, sendingNow, missingCount, failed, done };
}
