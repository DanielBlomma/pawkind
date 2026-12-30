import { expect, type Browser } from "@playwright/test";

import { expectOneLimit, openPage, type Visit } from "./limit";

/**
 * The visits of an API that never answers wait at the same time. Each visit starts with an empty log, and the next visit
 * starts when the API has all the reads of this one, so no visit can use the reads of a different visit.
 */
export async function visitSilentApi(browser: Browser, api: { log: string[] }, visits: Visit[], session: boolean) {
  const waits: Promise<PromiseSettledResult<void>[]>[] = [];
  for (const visit of visits) {
    const page = await openPage(browser, visit.viewport, session);
    api.log.length = 0;
    waits.push(Promise.allSettled([expectOneLimit(page, visit)]));
    const missing = () => visit.reads.filter((read) => !api.log.includes(`GET ${read} silent`));
    await expect.poll(missing, { message: `the reads of ${visit.path}` }).toEqual([]);
  }
  const results = (await Promise.all(waits)).flat();
  const failed = results.flatMap((result) => (result.status === "rejected" ? [String(result.reason)] : []));
  expect(failed).toEqual([]);
}
