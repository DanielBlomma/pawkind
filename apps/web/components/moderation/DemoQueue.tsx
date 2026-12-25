"use client";

import { useState } from "react";

import type { Queue } from "../../lib/moderation";
import { DemoReset } from "../demo/DemoReset";
import { SentItems } from "../demo/SentItems";
import { QueueDemo } from "./queueDemo";
import { ReviewQueue } from "./ReviewQueue";

const decideFixed = async () => "ok" as const;

/**
 * The real queue view in demo mode (#3112): first the items that the demo shelter sent, then the fixed items. A
 * decision on a fixed item stays in the tab. Reset demo starts the queue again (key), so the fixed items come back.
 */
export function DemoQueue({ initial }: { initial: Queue }) {
  const [round, setRound] = useState(0);
  return (
    <QueueDemo value={decideFixed}>
      <DemoReset onReset={() => setRound(round + 1)} />
      <ReviewQueue key={round} initial={initial} sent={(onDone) => <SentItems onDone={onDone} />} />
    </QueueDemo>
  );
}
