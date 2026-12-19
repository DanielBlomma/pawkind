"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import type { Action, Kind } from "../../lib/moderation";
import { HistoryLink } from "./HistoryLink";

export type Done = { kind: Kind; action: Action; id: string; name: string };

/**
 * The result of the last decision as text, in a status region that is always on the page, so a screen reader says it.
 * The focus goes to the result, because the item with the pushed button left the queue.
 */
export function DecisionResult({ done }: { done: Done | null }) {
  const t = useTranslations("Moderation");
  const text = useRef<HTMLParagraphElement>(null);
  useEffect(() => text.current?.focus(), [done]);
  return (
    <div role="status" className="moderation-result">
      {done && (
        <>
          <p ref={text} tabIndex={-1} className="pk-status__title">
            {t(`done.${done.kind}.${done.action}`, { name: done.name })}
          </p>
          <HistoryLink kind={done.kind} id={done.id} name={done.name} />
        </>
      )}
    </div>
  );
}
