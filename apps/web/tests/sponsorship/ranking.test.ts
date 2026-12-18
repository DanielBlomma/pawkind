import { expect, test } from "vitest";

import { ids, view } from "./rankingViews";

test("rule 1 (type of help) is stronger than rule 2 (verified), and rule 2 is stronger than rule 3 (amount)", () => {
  const views = [view("a", "food", 50, false), view("b", "medical", 900, true), view("c", "medical", 100, false)];
  expect(ids(views, "food", 200)).toEqual(["a:cause+amount", "b:verified", "c:amount"]);
  expect(ids([view("d", "food", 900, true), view("e", "food", 50, false)], "", 100)).toEqual(["d:verified", "e:amount"]);
});

test("a tie goes to the smallest remaining need, then to the campaign id", () => {
  const views = [view("zeta", "food", 300), view("beta", "food", 200), view("alpha", "food", 300), view("Beta", "food", 300)];
  expect(ids(views, "food", null)).toEqual(["beta:cause+verified", "Beta:cause+verified", "alpha:cause+verified"]);
});

test("the remaining need is within the amount also when it is equal to the amount", () => {
  expect(ids([view("a", "food", 500, false)], "", 500)).toEqual(["a:amount"]);
  expect(ids([view("a", "food", 500.01, false)], "", 500)).toEqual([]);
});
