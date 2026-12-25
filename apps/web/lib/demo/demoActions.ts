import type { Locale } from "../../i18n/routing";
import type { StoredUpdate } from "../campaignUpdates";
import type { Cause } from "../demoTypes";
import { changeDemo, readDemo, writeDemo } from "./demoStore";
import type { DemoCampaign, DemoKind, DemoUpdate } from "./demoTypes";

/** The last button of an update sends it to the demo moderator: Waiting for review. It rejects when the storage fails. */
export const addDemoUpdate = (update: Omit<StoredUpdate, "id">, locale: Locale) =>
  changeDemo(() => {
    const data = readDemo();
    const saved: DemoUpdate = { ...update, id: crypto.randomUUID(), status: "waiting", locale };
    writeDemo({ ...data, updates: [saved, ...data.updates] });
    return saved;
  });

/** cause: the type of help of a campaign. reasonLocale: the language of the reason, the page language of the demo moderator. */
type Published = { status: "published"; cause?: Cause };
export type DemoDecision = Published | { status: "rejected"; reason: string; reasonLocale: Locale };

/**
 * The decision of the demo moderator on an item that waits for review. A rejected item keeps the reason. It rejects when
 * the item does not wait for review or the storage fails.
 */
export const decideDemo = (kind: DemoKind, id: string, decision: DemoDecision) =>
  changeDemo(() => {
    const data = readDemo();
    const list: (DemoCampaign | DemoUpdate)[] = data[kind];
    if (!list.some((item) => item.id === id && item.status === "waiting")) throw new Error("No item waits for review");
    writeDemo({ ...data, [kind]: list.map((item) => (item.id === id ? { ...item, ...decision } : item)) });
  });
