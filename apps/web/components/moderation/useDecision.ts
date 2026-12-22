import { useContext, useRef, useState } from "react";

import { decide, type DecisionError } from "../../lib/decide";
import type { Action, Kind } from "../../lib/moderation";
import type { Done } from "./DecisionResult";
import { QueueDemo } from "./queueDemo";

type Item = { kind: Kind; id: string; name: string; onDone: (done: Done) => void };

/**
 * Approve and Reject of one item: one request at a time, the check of the reason, and the error. An empty reason
 * sends nothing. Each push of Reject with an empty reason gives a new alert (emptyCount), so a screen reader says it.
 */
export function useDecision({ kind, id, name, onDone }: Item) {
  const demo = useContext(QueueDemo);
  const reason = useRef<HTMLTextAreaElement>(null);
  const sending = useRef(false);
  const [sendingNow, setSendingNow] = useState(false);
  const [emptyCount, setEmptyCount] = useState(0);
  const [error, setError] = useState<DecisionError | null>(null);

  async function send(action: Action) {
    if (sending.current) return;
    const text = reason.current?.value.trim() ?? "";
    setError(null);
    if (action === "reject" && !text) {
      setEmptyCount((count) => count + 1);
      return reason.current?.focus();
    }
    setEmptyCount(0);
    sending.current = true;
    setSendingNow(true);
    const given = action === "reject" ? text : undefined;
    // A failed request (no network) is the same as no answer of the server.
    const result = demo ? "ok" : await decide(kind, id, action, given).catch(() => "unavailable" as const);
    sending.current = false;
    setSendingNow(false);
    if (result === "ok") return onDone({ kind, id, name, action });
    setError(result);
  }

  return { reason, send, sendingNow, emptyCount, error };
}
