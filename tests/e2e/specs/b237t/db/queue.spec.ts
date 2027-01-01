import { expect } from "@playwright/test";

import { test } from "../member";
import { labelsOf, modelApi, read, type Labels } from "../modelApi";

// B-237 criterion 2: the queue before the approval, the public list and the public page give the same label.
test("the moderator queue gives the label of the age, as the list and the page do", async ({ request, ages }) => {
  const expected: Labels = Object.fromEntries(ages.campaigns.map(({ id, label }) => [id, label]));
  expect(ages.queue).toMatchObject(expected);
  expect(labelsOf(await read(request, `${modelApi}/campaigns`))).toMatchObject(expected);
  const pages = [];
  for (const { id } of ages.campaigns) pages.push(await read(request, `${modelApi}/campaigns/${id}`));
  expect(labelsOf(pages)).toEqual(expected);
});
