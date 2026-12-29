import { expect, test } from "@playwright/test";

import { answerOf, open } from "./answer";
import { limit } from "./send";

/** B-226 criterion 2: the client sends only the headers. The web app refuses the Content-Length and does not wait for the body, as before. */
for (const [method, path] of [
  ["POST", "/api/species/suggestion"],
  ["PUT", "/api/shelters/paws-haven-kl/page/photo"],
  ["PUT", "/api/shelters/paws-haven-kl/campaigns/milo-vaccines/evidence"],
]) {
  test(`${method} ${path} with a Content-Length above 6 MB gives 413 before the body`, async () => {
    test.setTimeout(10_000);
    for (const size of [limit + 1, 50 * limit]) {
      const sending = open(method, path, { "content-length": String(size) });
      sending.flushHeaders();
      expect(await answerOf(sending)).toEqual({ status: 413, text: '{"detail":"Too large"}' });
    }
  });
}
