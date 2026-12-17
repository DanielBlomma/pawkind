import { beforeEach, expect, test } from "vitest";

import { campaignUpdatesKey, parseUpdates, saveUpdate } from "../../lib/campaignUpdates";
import { updateList } from "../../lib/updateList";

beforeEach(() => sessionStorage.clear());

const update = { campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo had his first vaccine." };
const stored = () => parseUpdates(sessionStorage.getItem(campaignUpdatesKey));

test("a published update is first in the list of the tab", () => {
  const first = saveUpdate(update);
  const second = saveUpdate({ ...update, text: "Second", photo: "data:image/jpeg;base64,AAAA" });
  expect(stored().map((item) => item.id)).toEqual([second.id, first.id]);
  expect(stored()[0]).toEqual(second);
});

test("text that is not an update list gives no updates", () => {
  expect(parseUpdates("{")).toEqual([]);
  expect(parseUpdates('{"a":1}')).toEqual([]);
  expect(parseUpdates('[{"id":"x","campaignId":"a","date":"2026-12-17"}]')).toEqual([]);
  const badPhoto = { id: "x", ...update, photo: "javascript:alert(1)" };
  expect(parseUpdates(JSON.stringify([badPhoto]))).toEqual([]);
});

test("the list has only the updates of the campaign, the newest date first, the tab first on the same date", () => {
  const fixture = [
    { key: "f1", date: "2026-12-17", text: "Fixture same day" },
    { key: "f2", date: "2026-12-10", text: "Fixture older" },
  ];
  const tab = [
    { id: "t2", ...update, text: "Tab newest" },
    { id: "o", ...update, campaignId: "coco-food", text: "Other campaign" },
    { id: "t1", ...update, date: "2026-12-01", text: "Tab old" },
  ];
  const texts = updateList(fixture, tab, "milo-vaccines").map((item) => item.text);
  expect(texts).toEqual(["Tab newest", "Fixture same day", "Fixture older", "Tab old"]);
});
