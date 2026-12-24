import { expect, test } from "@playwright/test";

import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };
import { photoTips } from "../../../../apps/web/lib/photoTips";
import { rows } from "./doc";

const licence = /^(CC0 1\.0|CC BY(-SA)? [1-4]\.0)$/;
const source = /^\[(Commons|Flickr)\]\(https:\/\/(commons\.wikimedia\.org\/wiki\/File:|www\.flickr\.com\/photos\/)\S+\)$/;
type Key = (typeof photoTips)[number];

// K1: 5 to 10 open-licensed photos, the old tips with their faults, and the new tips for each photo.
test("K1 the photo tips table lists each test photo, its faults and its tips", () => {
  const photos = rows("The test photos");
  const numbers = photos.map((row) => row[0]);
  expect(photos.length).toBeGreaterThanOrEqual(5);
  expect(photos.length).toBeLessThanOrEqual(10);
  for (const [, title, link, author, name] of photos) {
    expect([title, author].every(Boolean)).toBe(true);
    expect(link).toMatch(source);
    expect(name).toMatch(licence);
  }
  const old = rows("The old tips for each photo");
  expect(old.map((row) => row[0])).toEqual(numbers);
  for (const row of old) expect([row.length, row.slice(1).every(Boolean)]).toEqual([4, true]);
  const tips = rows("The new tips");
  expect(tips.map((row) => row[0])).toEqual([...photoTips]);
  const covered = new Set<string>();
  for (const [key, enText, msText, list] of tips) {
    expect([enText, msText]).toEqual([en.DraftEditor.tips[key as Key], ms.DraftEditor.tips[key as Key]]);
    for (const n of list.split(", ")) covered.add(n);
  }
  expect([...covered].sort()).toEqual([...numbers].sort());
});
