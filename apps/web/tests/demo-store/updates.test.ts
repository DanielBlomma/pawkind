import { beforeEach, expect, test } from "vitest";

import { addDemoUpdate, decideDemo } from "../../lib/demo/demoActions";
import { updateList } from "../../lib/updateList";
import { demoUpdates } from "../helpers/demoStore";

beforeEach(() => localStorage.clear());

const update = { campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo had his first vaccine." };

test("a sent update waits for review, the first of the list", () => {
  const first = addDemoUpdate(update);
  const second = addDemoUpdate({ ...update, text: "Second", photo: "data:image/jpeg;base64,AAAA" });
  expect(demoUpdates()).toEqual([second, first]);
  expect(first).toEqual({ ...update, id: first.id, status: "waiting" });
});

test("the moderator publishes an update, or rejects it with a reason", () => {
  const kept = addDemoUpdate(update);
  const refused = addDemoUpdate({ ...update, text: "Wrong" });
  decideDemo("updates", kept.id, { status: "published" });
  decideDemo("updates", refused.id, { status: "rejected", reason: "Not about Milo." });
  expect(demoUpdates()).toEqual([
    { ...refused, status: "rejected", reason: "Not about Milo." },
    { ...kept, status: "published" },
  ]);
});

test("the list has only the updates of the campaign, the newest date first, the demo first on the same date", () => {
  const fixture = [
    { key: "f1", date: "2026-12-17", text: "Fixture same day" },
    { key: "f2", date: "2026-12-10", text: "Fixture older" },
  ];
  const demo = [
    { id: "t2", ...update, text: "Demo newest" },
    { id: "o", ...update, campaignId: "coco-food", text: "Other campaign" },
    { id: "t1", ...update, date: "2026-12-01", text: "Demo old" },
  ];
  const texts = updateList(fixture, demo, "milo-vaccines").map((item) => item.text);
  expect(texts).toEqual(["Demo newest", "Fixture same day", "Fixture older", "Demo old"]);
});
