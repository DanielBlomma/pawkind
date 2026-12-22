"use client";

import type { Queue } from "../../lib/moderation";
import { QueueDemo } from "./queueDemo";
import { ReviewQueue } from "./ReviewQueue";

/** The real queue view in demo mode: the decisions stay in the tab and send no request (#3112). */
export function DemoQueue({ initial }: { initial: Queue }) {
  return (
    <QueueDemo value={true}>
      <ReviewQueue initial={initial} />
    </QueueDemo>
  );
}
