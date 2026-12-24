import { useContext, useRef, useState } from "react";

import { decide, type DecisionError } from "../../lib/decide";
import type { Action, Kind } from "../../lib/moderation";
import type { Done } from "./DecisionResult";
import { QueueDemo } from "./queueDemo";

/** needsCause: a campaign in review has no type of help (B-66). */
type Item = { kind: Kind; id: string; name: string; onDone: (done: Done) => void; needsCause?: boolean };

/**
 * Approve and Reject of one item: one request at a time, the checks of the reason and the type of help, and the
 * error. An empty field sends nothing. Each Reject with an empty reason gives a new alert (emptyCount).
 */
export function useDecision({ kind, id, name, onDone, needsCause }: Item) {
  const demo = useContext(QueueDemo);
  const reason = useRef<HTMLTextAreaElement>(null);
  const cause = useRef<HTMLSelectElement>(null);
  const sending = useRef(false);
  const [sendingNow, setSendingNow] = useState(false);
  const [emptyCount, setEmptyCount] = useState(0);
  const [error, setError] = useState<DecisionError | null>(null);

  async function send(action: Action) {
    if (sending.current) return;
    const text = action === "reject" ? (reason.current?.value.trim() ?? "") : undefined;
    const help = action === "approve" && needsCause ? cause.current?.value : undefined;
    setError(null);
    setEmptyCount((count) => (text === "" ? count + 1 : 0));
    if (text === "") return reason.current?.focus();
    if (help === "") return (setError("cause"), cause.current?.focus());
    sending.current = true;
    setSendingNow(true);
    // No network is the same as no answer.
    const result = demo ? "ok" : await decide(kind, id, action, text, help).catch(() => "unavailable" as const);
    sending.current = false;
    setSendingNow(false);
    if (result === "ok") return onDone({ kind, id, name, action });
    setError(result);
  }

  return { reason, cause, send, sendingNow, emptyCount, error };
}
