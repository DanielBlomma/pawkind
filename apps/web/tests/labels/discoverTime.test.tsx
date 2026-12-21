import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { api, renderDiscover } from "../discover/page";
import { view } from "../extra-help/views";

// B-73: Discover gives the list and the featured campaign the same time, so a card and the featured campaign of the
// same campaign show the same labels.
afterEach(cleanup);

test("the list and the featured campaign get their labels from one time", async () => {
  api.list.mockResolvedValue([view("a")]);
  api.campaign.mockResolvedValue(view("a"));
  await renderDiscover("en");
  const listTime = api.list.mock.lastCall![2];
  expect(listTime).toEqual(expect.any(Number));
  expect(api.campaign.mock.lastCall![1]).toBe(listTime);
});
