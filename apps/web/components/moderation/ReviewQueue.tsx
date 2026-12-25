"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";

import type { Queue } from "../../lib/moderation";
import { CampaignItem } from "./CampaignItem";
import { DecisionResult, type Done } from "./DecisionResult";
import { FlaggedSessions } from "./FlaggedSessions";
import { QueueGroup } from "./QueueGroup";
import { afterDecision } from "./queueAfter";
import { ShelterItem } from "./ShelterItem";

/**
 * The review queue in three groups, then the sessions that the bot model flags (B-72). After a decision, the item
 * leaves the list and a status line tells the result. sent: the items of the demo store, first in the demo queue.
 */
export function ReviewQueue({ initial, sent }: { initial: Queue; sent?: (onDone: (done: Done) => void) => ReactNode }) {
  const t = useTranslations("Moderation");
  const [queue, setQueue] = useState(initial);
  const [done, setDone] = useState<Done | null>(null);
  function finish(result: Done) {
    setQueue((old) => afterDecision(old, result));
    setDone(result);
  }
  const { shelters, campaigns, reported, flagged_sessions: flagged } = queue;
  const empty = shelters.length + campaigns.length + reported.length + flagged.length === 0;
  return (
    <>
      <DecisionResult done={done} />
      {empty && <p className="browse-count">{t("empty")}</p>}
      {sent?.(finish)}
      <QueueGroup group="shelters" count={shelters.length}>
        {shelters.map((item) => (
          <ShelterItem key={item.id} shelter={item} onDone={finish} />
        ))}
      </QueueGroup>
      {(["campaigns", "reported"] as const).map((group) => (
        <QueueGroup key={group} group={group} count={queue[group].length}>
          {queue[group].map((item) => (
            <CampaignItem key={item.id} campaign={item} reported={group === "reported"} onDone={finish} />
          ))}
        </QueueGroup>
      ))}
      <FlaggedSessions sessions={flagged} />
    </>
  );
}
