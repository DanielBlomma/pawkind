"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import type { Action } from "../../lib/moderation";
import type { ItemKind } from "../../lib/moderationItem";
import { HistoryLink } from "./HistoryLink";
import { itemName } from "./itemName";

/** lang: the language of the name when it is not the language of the page. */
export type Done = { kind: ItemKind; action: Action; id: string; name: string; lang?: string };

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
            {t.rich(`done.${done.kind}.${done.action}`, itemName(done.name, done.lang))}
          </p>
          {done.kind !== "update" && <HistoryLink kind={done.kind} id={done.id} name={done.name} />}
        </>
      )}
    </div>
  );
}
