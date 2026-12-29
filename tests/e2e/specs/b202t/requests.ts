import { expect } from "@playwright/test";

import { modelRequests } from "../b148t/stub";

type Data = { source?: object; translation?: object };

const requests = () => modelRequests().map((line) => JSON.parse((JSON.parse(line) as { user: string }).user) as Data);

/** The model got exactly these source texts to translate, one request for each. */
export function expectSources(sources: object[]) {
  expect(requests().filter((data) => !data.translation)).toEqual(sources);
}

/** The meaning check got these replies of the model. An empty list: it got none, so the rules refused them. */
export function expectJudged(replies: object[]) {
  const judged = requests().flatMap(({ translation }) => (translation ? [translation] : []));
  if (replies.length === 0) expect(judged).toEqual([]);
  for (const reply of replies) expect(judged).toContainEqual(reply);
}
