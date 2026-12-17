import { expect, test, type Page } from "@playwright/test";

import { consoleErrors } from "./consoleErrors";

// B-49: the console check lets only one native 404 message of each 404 document pass.
const native404 = "Failed to load resource: the server responded with a status of 404 (Not Found)";
const bodies: Record<string, string> = {
  plain: "<h1>Not found</h1>",
  same: '<h1>Not found</h1><img alt="" src="/b49-probe/same">',
  log: `<h1>Not found</h1><script>console.error("${native404}")</script>`,
  throw: '<h1>Not found</h1><script>throw new Error("probe page error")</script>',
};

/** /b49-probe/{name} gives the status 404 with the body of the name. */
async function probe404(page: Page) {
  await page.route("**/b49-probe/**", (route) => {
    const name = new URL(route.request().url()).pathname.split("/")[2];
    return route.fulfill({ status: 404, contentType: "text/html", body: bodies[name] ?? bodies.plain });
  });
}

test("one native 404 message of each 404 document passes, also for two documents", async ({ page }) => {
  await probe404(page);
  const errors = consoleErrors(page, true);
  await page.goto("/b49-probe/plain");
  await page.goto("/b49-probe/plain-2");
  expect(errors()).toEqual([]);
});

for (const [name, expected] of [
  ["same", `${native404} /b49-probe/same`],
  ["log", `${native404} /b49-probe/log`],
  ["throw", "probe page error"],
]) {
  test(`a fault on the 404 page (${name}) stays in the list`, async ({ page, baseURL }) => {
    await probe404(page);
    const errors = consoleErrors(page, true);
    await page.goto(`/b49-probe/${name}`);
    await expect.poll(errors).toEqual([expected.replace(" /", ` ${baseURL}/`)]);
  });
}

test("without document404, the native 404 message of the document stays", async ({ page, baseURL }) => {
  await probe404(page);
  const errors = consoleErrors(page);
  await page.goto("/b49-probe/plain");
  await expect.poll(errors).toEqual([`${native404} ${baseURL}/b49-probe/plain`]);
});
