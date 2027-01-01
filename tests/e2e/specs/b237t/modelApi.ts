import { expect, type APIRequestContext } from "@playwright/test";

/** The API with the test model (tests/e2e/modelServers.ts), on the same database as the API with no model. */
const port = Number(process.env.E2E_PORT_BASE ?? 11000);
export const modelApi = `http://127.0.0.1:${port + 4}`;
export const noModelApi = `http://127.0.0.1:${port + 1}`;

type Item = { id: string; needs_extra_help: boolean };
export type Labels = Record<string, boolean>;

/** The JSON of a GET that must succeed. */
export async function read(session: APIRequestContext, url: string) {
  const answer = await session.get(url);
  expect(answer.status(), url).toBe(200);
  return answer.json();
}

export const labelsOf = (items: Item[]): Labels => Object.fromEntries(items.map((item) => [item.id, item.needs_extra_help]));

/** The label of each campaign in the queue of this moderator. */
export const queueLabels = async (moderator: APIRequestContext) =>
  labelsOf((await read(moderator, `${modelApi}/moderation/queue`)).campaigns);
