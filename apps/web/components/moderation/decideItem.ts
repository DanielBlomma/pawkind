import { decide } from "../../lib/decide";
import type { DecisionResult } from "../../lib/decisionErrors";
import type { DemoDecide } from "../../lib/moderationItem";

/** The decision of the demo queue, or the request of the real queue. The API has no review of an update. */
export async function decideItem(demo: DemoDecide | null, ...[kind, ...decision]: Parameters<DemoDecide>): Promise<DecisionResult> {
  if (demo) return demo(kind, ...decision);
  if (kind === "update") return "notFound";
  // No network is the same as no answer.
  return decide(kind, ...decision).catch(() => "unavailable" as const);
}
