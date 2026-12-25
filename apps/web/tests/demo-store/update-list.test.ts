import { expect, test } from "vitest";

import { updateList } from "../../lib/updateList";

const update = { campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo had his first vaccine.", status: "published" as const };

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
  const texts = updateList(fixture, demo, "milo-vaccines", "en").map((item) => item.text);
  expect(texts).toEqual(["Demo newest", "Fixture same day", "Fixture older", "Demo old"]);
});

test("an update in the other language gets its lang; an update in the page language gets none", () => {
  const demo = [
    { id: "m", ...update, locale: "ms" as const },
    { id: "e", ...update, locale: "en" as const },
  ];
  expect(updateList([], demo, "milo-vaccines", "en").map((item) => item.lang)).toEqual(["ms", undefined]);
});
