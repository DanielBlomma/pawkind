import { expect, test } from "vitest";

import { iso, labels, now } from "./clock";

// B-73 K1: each label shows only when its data rule is true. A fixed clock.
test("a campaign with no true rule has no label", () => {
  expect(labels({})).toEqual([]);
});

test.each([
  [true, ["needsExtraHelp"]],
  [false, []],
  [undefined, []],
])("Needs extra help: needs_extra_help %s", (flag, expected) => {
  expect(labels({ needs_extra_help: flag })).toEqual(expected);
});

test.each([
  [true, ["verifiedNeed"]],
  [false, []],
])("Verified need: verified %s", (verified, expected) => {
  expect(labels({ verified })).toEqual(expected);
});

test("all four labels come in the fixed priority", () => {
  const all = { needs_extra_help: true, raised: 900, target: 1000, verified: true, published_at: iso(now) };
  expect(labels(all)).toEqual(["needsExtraHelp", "almostThere", "verifiedNeed", "new"]);
  expect(labels({ ...all, needs_extra_help: false, raised: 0 })).toEqual(["verifiedNeed", "new"]);
});
