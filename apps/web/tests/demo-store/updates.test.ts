import { beforeEach, expect, test } from "vitest";

import { addDemoUpdate, decideDemo } from "../../lib/demo/demoActions";
import { demoUpdates } from "../helpers/demoStore";

beforeEach(() => localStorage.clear());

const update = { campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo had his first vaccine." };

test("a sent update waits for review, with the page language, the first of the list", async () => {
  const first = await addDemoUpdate(update, "ms");
  const second = await addDemoUpdate({ ...update, text: "Second", photo: "data:image/jpeg;base64,AAAA" }, "en");
  expect(demoUpdates()).toEqual([second, first]);
  expect(first).toEqual({ ...update, id: first.id, status: "waiting", locale: "ms" });
});

test("the moderator publishes an update, or rejects it with a reason", async () => {
  const kept = await addDemoUpdate(update, "en");
  const refused = await addDemoUpdate({ ...update, text: "Wrong" }, "en");
  await decideDemo("updates", kept.id, { status: "published" });
  await decideDemo("updates", refused.id, { status: "rejected", reason: "Not about Milo.", reasonLocale: "ms" });
  expect(demoUpdates()).toEqual([
    { ...refused, status: "rejected", reason: "Not about Milo.", reasonLocale: "ms" },
    { ...kept, status: "published" },
  ]);
});
