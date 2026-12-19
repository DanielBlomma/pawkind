"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import type { Queue, QueueCampaign } from "../../lib/moderation";
import { CampaignItem } from "./CampaignItem";
import { DecisionResult, type Done } from "./DecisionResult";
import { QueueGroup } from "./QueueGroup";
import { ShelterItem } from "./ShelterItem";

/** The queue without the item of the decision. */
function without(queue: Queue, { kind, id }: Done): Queue {
  if (kind === "shelter") return { ...queue, shelters: queue.shelters.filter((item) => item.id !== id) };
  const keep = (item: QueueCampaign) => item.id !== id;
  return { ...queue, campaigns: queue.campaigns.filter(keep), reported: queue.reported.filter(keep) };
}

/** The review queue in three groups. After a decision, the item leaves the list and a status line tells the result. */
export function ReviewQueue({ initial }: { initial: Queue }) {
  const t = useTranslations("Moderation");
  const [queue, setQueue] = useState(initial);
  const [done, setDone] = useState<Done | null>(null);
  function finish(result: Done) {
    setQueue((old) => without(old, result));
    setDone(result);
  }
  const empty = queue.shelters.length + queue.campaigns.length + queue.reported.length === 0;
  return (
    <>
      <DecisionResult done={done} />
      {empty && <p className="browse-count">{t("empty")}</p>}
      <QueueGroup group="shelters" count={queue.shelters.length}>
        {queue.shelters.map((item) => (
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
    </>
  );
}
