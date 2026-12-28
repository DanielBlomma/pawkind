import { expect, test } from "vitest";

import { notFoundRewrites } from "../../lib/notFoundRewrites";

test("only the exact path goes to the route handler, not to the 404 page (#3641)", () => {
  const source = notFoundRewrites.afterFiles.at(-1)?.source.replace("/api/:path", "") ?? "";
  const notFound = (path: string) => new RegExp(`^${source}$`).test(path);
  expect(notFound("moderation/campaigns/kiki/evidence")).toBe(false);
  expect(notFound("moderation/campaigns/kiki/evidence/x")).toBe(true);
  expect(notFound("moderation/campaigns/kiki")).toBe(true);
});
