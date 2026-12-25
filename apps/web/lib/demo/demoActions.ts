import type { StoredUpdate } from "../campaignUpdates";
import { readDemo, writeDemo } from "./demoStore";
import type { DemoCampaign, DemoKind, DemoUpdate } from "./demoTypes";

/** The last button of an update sends it to the demo moderator: Waiting for review. It throws when the storage fails. */
export function addDemoUpdate(update: Omit<StoredUpdate, "id">): DemoUpdate {
  const data = readDemo();
  const saved: DemoUpdate = { ...update, id: crypto.randomUUID(), status: "waiting" };
  writeDemo({ ...data, updates: [saved, ...data.updates] });
  return saved;
}

export type DemoDecision = { status: "published" } | { status: "rejected"; reason: string };

/**
 * The decision of the demo moderator on an item that waits for review. A rejected item keeps the reason. It throws when
 * the item does not wait for review or the storage fails.
 */
export function decideDemo(kind: DemoKind, id: string, decision: DemoDecision) {
  const data = readDemo();
  const list: (DemoCampaign | DemoUpdate)[] = data[kind];
  if (!list.some((item) => item.id === id && item.status === "waiting")) throw new Error("No item waits for review");
  const next = list.map((item) => (item.id === id ? { ...item, ...decision } : item));
  writeDemo({ ...data, [kind]: next });
}
