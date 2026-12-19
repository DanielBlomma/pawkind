import { expect } from "@playwright/test";

import { stored } from "./db";

/**
 * B-22 criterion 2: the audit events of the campaign are exactly these [action, revision], each by the member with this
 * email. The time of the newest event is between the start of the step and now, and the times are in sequence.
 */
export function expectEvents(campaign: string, expected: [string, number][], email: string, stepStart: number) {
  const { events } = stored(campaign);
  console.log(`audit events of ${campaign}: ${JSON.stringify(events)}`);
  expect(events.map(([action, revision, member]) => [action, revision, member])).toEqual(
    expected.map(([action, revision]) => [action, revision, email]),
  );
  const times = events.map(([, , , time]) => Date.parse(time));
  expect(times).toEqual([...times].sort((a, b) => a - b));
  expect(times.at(-1)).toBeGreaterThanOrEqual(stepStart);
  expect(times.at(-1)).toBeLessThanOrEqual(Date.now());
}

/** The status of the campaign and the story of its newest revision in the database. */
export function expectNewest(campaign: string, status: string, story: string) {
  const { status: found, revisions } = stored(campaign);
  expect([found, revisions.at(-1)?.[1].parts.story]).toEqual([status, story]);
}
