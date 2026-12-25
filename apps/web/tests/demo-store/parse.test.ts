import { expect, test } from "vitest";

import { parseDemo } from "../../lib/demo/demoParse";
import { bobby } from "../draft-editor/helpers";

const empty = { campaigns: [], updates: [] };
const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };
const update = { id: "u", campaignId: "milo-vaccines", date: "2026-12-17", text: "Milo is well.", status: "waiting" };
const parse = (data: object) => parseDemo(JSON.stringify(data));

test("text that is not demo data gives empty lists", () => {
  expect(parseDemo(null)).toEqual(empty);
  expect(parseDemo("{")).toEqual(empty);
  expect(parseDemo("[1]")).toEqual(empty);
});

test("only the bad updates are left out: a bad status, reason, language or calendar date", () => {
  const bad = [{ status: "lost" }, { reason: 1 }, { locale: "sv" }, { reasonLocale: "fr" }, { date: "bad date" }, { date: "2026-02-30" }];
  const updates = [update, ...bad.map((change, index) => ({ ...update, id: `b${index}`, ...change }))];
  expect(parse({ updates })).toEqual({ campaigns: [], updates: [update] });
});

const badFacts = [{ cause: "toys" }, { createdAt: undefined }, { createdAt: "2026-02-30T10:00:00Z" }, { createdAt: "9999-12-31T23:00:00.000Z" }, { createdAt: "+275760-09-13T00:00:00.000Z" }, { evidenceType: {} }];

test("only the bad campaigns are left out: bad facts, or a sent campaign without three text parts", () => {
  const facts = { ...bobby, createdAt: "2026-12-16T18:00:00.000Z" };
  const good = { ...facts, id: "c", cause: "food", status: "waiting", parts, locale: "en" };
  const bad = [{ target: "1500" }, { age: 3 }, { parts: { ...parts, title: { x: 1 } } }, { parts: undefined }, { status: "rejected", parts: null }, ...badFacts];
  const campaigns = [good, { ...facts, id: "d", status: "draft" }, ...bad.map((change, index) => ({ ...good, id: `b${index}`, ...change }))];
  expect(parse({ campaigns }).campaigns.map((item) => item.id)).toEqual(["c", "d"]);
});
